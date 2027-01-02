//! Finding photos and videos in files and folders, and when each was taken.

use std::collections::HashSet;
use std::fs::File;
use std::io::BufReader;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;

use chrono::{DateTime, Local};
use serde::{Deserialize, Serialize};

use super::probe::{probe, Hdr};
use super::Engine;
use crate::{photo, Progress, Result};

pub const PHOTOS: &[&str] = &["jpg", "jpeg", "png", "webp", "heic", "heif", "bmp", "tif", "tiff", "gif"];
pub const VIDEOS: &[&str] = &["mp4", "mov", "m4v", "avi", "mkv", "webm", "mts", "m2ts", "3gp", "3g2", "mpg", "mpeg", "wmv", "flv", "dv"];
/// More than this is not a pick for one reel; the newest are kept.
pub const MOST: usize = 4000;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Kind {
    Photo,
    Video,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Media {
    pub path: PathBuf,
    pub kind: Kind,
    /// 0 when not known yet (iPhone photos).
    pub width: u32,
    pub height: u32,
    pub duration: f64,
    /// Local time, "2026-10-31T17:00:00".
    pub taken: String,
    pub hdr: Hdr,
    pub untagged: bool,
    pub has_audio: bool,
}

#[derive(Debug, Clone, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Found {
    pub files: Vec<Media>,
    /// Files that are photos or videos by name but could not be read.
    pub unreadable: Vec<PathBuf>,
    /// Photos and videos looked at, before choosing by date.
    pub seen: usize,
    /// There were more than `MOST`.
    pub too_many: bool,
}

pub fn kind_of(p: &Path) -> Option<Kind> {
    let e = p.extension()?.to_string_lossy().to_ascii_lowercase();
    if PHOTOS.contains(&e.as_str()) {
        Some(Kind::Photo)
    } else if VIDEOS.contains(&e.as_str()) {
        Some(Kind::Video)
    } else {
        None
    }
}

fn walk(dir: &Path, depth: usize, out: &mut Vec<(PathBuf, Kind)>) {
    let Ok(list) = std::fs::read_dir(dir) else { return };
    for e in list.flatten() {
        let p = e.path();
        let name = e.file_name().to_string_lossy().into_owned();
        // Hidden files, and the insides of photo apps' libraries (thousands of small copies).
        if name.starts_with('.') || name.ends_with(".photoslibrary") || name.ends_with(".app") || name == "node_modules" {
            continue;
        }
        match e.file_type() {
            Ok(t) if t.is_dir() && depth < 8 => walk(&p, depth + 1, out),
            Ok(t) if t.is_file() || t.is_symlink() => out.extend(kind_of(&p).map(|k| (p, k))),
            _ => {}
        }
    }
}

fn changed(p: &Path) -> Option<DateTime<Local>> {
    std::fs::metadata(p).and_then(|m| m.modified()).ok().map(DateTime::from)
}

fn stamp(t: DateTime<Local>) -> String {
    t.format("%Y-%m-%dT%H:%M:%S").to_string()
}

/// When a photo was taken, from the camera's note inside it. Reads only the start of the file.
fn photo_taken(p: &Path) -> Option<String> {
    let exif = exif::Reader::new().read_from_container(&mut BufReader::new(File::open(p).ok()?)).ok()?;
    let f = exif.get_field(exif::Tag::DateTimeOriginal, exif::In::PRIMARY).or_else(|| exif.get_field(exif::Tag::DateTime, exif::In::PRIMARY))?;
    let s = f.display_value().to_string();
    (s.len() >= 19 && !s.starts_with("0000")).then(|| s[..19].replace(' ', "T"))
}

fn look(engine: &Engine, p: &Path, kind: Kind) -> Result<Media> {
    let when = || changed(p).map(stamp).unwrap_or_default();
    let m = Media { path: p.to_path_buf(), kind, width: 0, height: 0, duration: 0.0, taken: String::new(), hdr: Hdr::None, untagged: false, has_audio: false };
    Ok(match kind {
        Kind::Photo => {
            let (w, h) = if photo::is_heic(p) { (0, 0) } else { photo_size(p)? };
            Media { width: w, height: h, taken: photo_taken(p).unwrap_or_else(when), ..m }
        }
        Kind::Video => {
            let i = probe(engine, p)?;
            if i.width == 0 || i.duration < 0.2 {
                return Err(crate::Error::invalid("no pictures in this video"));
            }
            Media { width: i.width, height: i.height, duration: i.duration, taken: i.taken.unwrap_or_else(when), hdr: i.hdr, untagged: i.untagged, has_audio: i.has_audio, ..m }
        }
    })
}

/// Width and height the right way up, from the start of the file.
fn photo_size(p: &Path) -> Result<(u32, u32)> {
    let r = image::ImageReader::open(p).map_err(|e| crate::Error::io(p, e))?.with_guessed_format().map_err(|e| crate::Error::io(p, e))?;
    let (w, h) = r.into_dimensions()?;
    let turned = File::open(p)
        .ok()
        .and_then(|f| exif::Reader::new().read_from_container(&mut BufReader::new(f)).ok())
        .and_then(|e| e.get_field(exif::Tag::Orientation, exif::In::PRIMARY).and_then(|f| f.value.get_uint(0)))
        .is_some_and(|o| o >= 5);
    Ok(if turned { (h, w) } else { (w, h) })
}

/// Photos and videos in `paths` (files or folders), oldest first. `days` keeps only those taken
/// from the first day to the last ("2026-10-31", both included).
pub fn scan(engine: &Engine, paths: &[PathBuf], days: Option<(String, String)>, progress: &Progress) -> Result<Found> {
    progress.step(0.0, "Looking for photos and videos…")?;
    let mut all = Vec::new();
    for p in paths {
        if p.is_dir() {
            walk(p, 0, &mut all);
        } else {
            all.extend(kind_of(p).map(|k| (p.clone(), k)));
        }
    }
    let mut once = HashSet::new();
    all.retain(|(p, _)| once.insert(p.clone()));
    // An iPhone "live photo" is a photo plus a 3-second video of the same name: the photo is enough.
    let stills: HashSet<PathBuf> = all.iter().filter(|(_, k)| *k == Kind::Photo).map(|(p, _)| p.with_extension("")).collect();
    let seen = all.len();
    if let Some((from, _)) = &days {
        // A file last changed before the first day can't have been filmed after it.
        all.retain(|(p, _)| changed(p).is_none_or(|t| stamp(t)[..10] >= from[..]));
    }
    let too_many = all.len() > MOST;
    if too_many {
        all.sort_by_key(|(p, _)| std::cmp::Reverse(changed(p)));
        all.truncate(MOST);
    }

    let next = AtomicUsize::new(0);
    let done = Mutex::new(Vec::with_capacity(all.len()));
    let stop = Mutex::new(None);
    std::thread::scope(|s| {
        for _ in 0..std::thread::available_parallelism().map_or(4, |n| n.get()).min(8) {
            s.spawn(|| loop {
                let i = next.fetch_add(1, Ordering::Relaxed);
                let Some((p, k)) = all.get(i) else { break };
                if let Err(e) = progress.item(i, all.len(), &format!("Looking at {} of {}…", i + 1, all.len())) {
                    *stop.lock().unwrap() = Some(e);
                    break;
                }
                let r = look(engine, p, *k);
                done.lock().unwrap().push((p.clone(), r));
            });
        }
    });
    if let Some(e) = stop.into_inner().unwrap() {
        return Err(e);
    }
    let mut found = Found { seen, too_many, ..Found::default() };
    for (p, r) in done.into_inner().unwrap() {
        match r {
            Ok(m) if m.kind == Kind::Video && m.duration < 4.0 && stills.contains(&p.with_extension("")) => {}
            Ok(m) if days.as_ref().is_none_or(|(a, b)| m.taken.len() >= 10 && m.taken[..10] >= a[..] && m.taken[..10] <= b[..]) => found.files.push(m),
            Ok(_) => {}
            Err(_) => found.unreadable.push(p),
        }
    }
    found.files.sort_by(|a, b| a.taken.cmp(&b.taken).then_with(|| a.path.cmp(&b.path)));
    found.unreadable.sort();
    Ok(found)
}
