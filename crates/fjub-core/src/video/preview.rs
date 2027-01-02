//! Small pictures for the screen: thumbnails, and the frames the preview plays.

use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime};

use super::decode::{Frames, Want};
use super::scan::{Kind, Media};
use super::Engine;
use crate::{photo, Error, Result};

/// A name that changes when the file does.
pub fn key(path: &Path, more: &str) -> String {
    let m = std::fs::metadata(path).ok();
    let changed = m.as_ref().and_then(|m| m.modified().ok()).and_then(|t| t.duration_since(SystemTime::UNIX_EPOCH).ok()).map_or(0, |d| d.as_millis());
    let text = format!("{}|{}|{changed}|{more}", path.display(), m.map_or(0, |m| m.len()));
    // FNV-1a, twice with different starts: short, and steady between versions.
    let hash = |seed: u64| text.bytes().fold(seed, |h, b| (h ^ b as u64).wrapping_mul(0x0100_0000_01b3));
    format!("{:016x}{:016x}", hash(0xcbf2_9ce4_8422_2325), hash(0x9ae1_6a3b_2f90_404f))
}

fn fit((w, h): (u32, u32), short: u32) -> (u32, u32) {
    let k = (short as f64 / w.min(h).max(1) as f64).min(1.0);
    let even = |v: u32| ((v as f64 * k / 2.0).round() as u32 * 2).max(2);
    (even(w), even(h))
}

fn save(rgb: &[u8], w: u32, h: u32, out: &Path, quality: u8) -> Result<()> {
    let img = image::RgbImage::from_raw(w, h, rgb.to_vec()).ok_or_else(|| Error::invalid("bad picture size"))?;
    crate::paths::write_atomic(out, &photo::encode_jpeg(&img.into(), quality, None)?)
}

/// One picture from a photo or video, `short` pixels on its short side.
pub fn still(engine: &Engine, m: &Media, at: f64, short: u32, dir: &Path) -> Result<PathBuf> {
    let out = dir.join(format!("{}.jpg", key(&m.path, &format!("still {at:.3} {short}"))));
    if out.exists() {
        return Ok(out);
    }
    std::fs::create_dir_all(dir).map_err(|e| Error::io(dir, e))?;
    match m.kind {
        Kind::Photo => {
            let img = photo::flatten_alpha(photo::load_oriented(&m.path)?, [255; 3]);
            let (w, h) = fit((img.width(), img.height()), short);
            save(&photo::resize_exact(&img, (w, h))?.to_rgb8(), w, h, &out, 86)?;
        }
        Kind::Video => {
            let mut f = Frames::open(engine, &want(m, at, 0.5, 10.0, short, dir))?;
            if !f.go_to(0) {
                // Right at the end there may be no picture left: step back a little.
                f = Frames::open(engine, &want(m, (at - 0.5).max(0.0), 0.6, 10.0, short, dir))?;
                if !f.go_to(0) {
                    return Err(Error::invalid("This video has no picture there."));
                }
            }
            save(&f.pixels, f.width, f.height, &out, 82)?;
        }
    }
    Ok(out)
}

fn want(m: &Media, start: f64, length: f64, fps: f64, short: u32, work: &Path) -> Want {
    Want { path: m.path.clone(), start, length, speed: 1.0, fps, size: fit((m.width, m.height), short), cut: None, hdr: m.hdr, untagged: m.untagged, skim: false, work: work.to_path_buf() }
}

/// Pictures of `start..start+length` at `fps`, for playing on the screen. Returns their paths in order.
pub fn strip(engine: &Engine, m: &Media, start: f64, length: f64, fps: f64, short: u32, dir: &Path) -> Result<Vec<PathBuf>> {
    let home = dir.join(key(&m.path, &format!("strip {start:.3} {length:.3} {fps} {short}")));
    let done = home.join("done");
    if let Some(n) = std::fs::read_to_string(&done).ok().and_then(|s| s.trim().parse::<usize>().ok()) {
        return Ok((0..n).map(|i| home.join(format!("{i:04}.jpg"))).collect());
    }
    std::fs::create_dir_all(&home).map_err(|e| Error::io(&home, e))?;
    let mut f = Frames::open(engine, &want(m, start, length, fps, short, dir))?;
    let mut list = Vec::new();
    let most = (length * fps).ceil() as usize + 1;
    while list.len() < most && f.advance() {
        let p = home.join(format!("{:04}.jpg", list.len()));
        save(&f.pixels, f.width, f.height, &p, 74)?;
        list.push(p);
    }
    if list.is_empty() {
        return Err(Error::invalid("This part of the video could not be read."));
    }
    crate::paths::write_atomic(&done, list.len().to_string().as_bytes())?;
    Ok(list)
}

/// Remove pictures not used for `days`, so they don't fill the disk.
pub fn tidy(dir: &Path, days: u64) {
    let Ok(list) = std::fs::read_dir(dir) else { return };
    for e in list.flatten() {
        let old = e.metadata().and_then(|m| m.modified()).ok().and_then(|t| t.elapsed().ok()).is_some_and(|a| a > Duration::from_secs(days * 86_400));
        if old {
            let p = e.path();
            let _ = if p.is_dir() { std::fs::remove_dir_all(&p) } else { std::fs::remove_file(&p) };
        }
    }
}
