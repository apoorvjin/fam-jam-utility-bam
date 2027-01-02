//! Facts about a video or song, read from what FFmpeg says about it.

use std::path::Path;
use std::process::Stdio;

use chrono::{DateTime, Local, NaiveDateTime};
use serde::{Deserialize, Serialize};

use super::{input, Engine};
use crate::{Error, Result};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "lowercase")]
pub enum Hdr {
    #[default]
    None,
    /// What iPhones record ("HDR video").
    Hlg,
    Pq,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
pub struct Probe {
    pub duration: f64,
    /// As seen on screen (after turning). 0 for a song.
    pub width: u32,
    pub height: u32,
    pub fps: f64,
    pub has_audio: bool,
    pub hdr: Hdr,
    /// An HD video that doesn't say how its colours are stored.
    pub untagged: bool,
    /// When it was filmed, in the camera's local time: "2026-10-31T17:00:00".
    pub taken: Option<String>,
}

pub fn probe(engine: &Engine, path: &Path) -> Result<Probe> {
    let out = engine.command().arg("-i").arg(input(path)).stderr(Stdio::piped()).output().map_err(|e| Error::io(&engine.ffmpeg, e))?;
    let text = String::from_utf8_lossy(&out.stderr);
    let p = parse(&text);
    if p.width == 0 && !p.has_audio {
        let name = path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
        return Err(Error::invalid(format!("“{name}” could not be opened as a video or song.")));
    }
    Ok(p)
}

fn clock(s: &str) -> Option<f64> {
    let mut t = 0.0;
    for part in s.split(':') {
        t = t * 60.0 + part.trim().parse::<f64>().ok()?;
    }
    Some(t)
}

fn size(s: &str) -> Option<(u32, u32)> {
    let (w, h) = s.split_once('x')?;
    Some((w.parse().ok()?, h.parse().ok()?))
}

fn when(s: &str) -> Option<String> {
    let s = s.trim();
    // "2026-10-31T17:00:00+0530": already the local time where it was filmed.
    if let Ok(t) = DateTime::parse_from_str(s, "%Y-%m-%dT%H:%M:%S%z") {
        return Some(t.naive_local().format("%Y-%m-%dT%H:%M:%S").to_string());
    }
    let utc = NaiveDateTime::parse_from_str(s.trim_end_matches('Z'), "%Y-%m-%dT%H:%M:%S%.f").ok()?.and_utc();
    // Cameras with no clock write 1904 or 1970.
    (utc.timestamp() > 631_152_000).then(|| utc.with_timezone(&Local).format("%Y-%m-%dT%H:%M:%S").to_string())
}

pub(crate) fn parse(text: &str) -> Probe {
    let mut p = Probe::default();
    let mut apple = None;
    let mut created = None;
    let mut turned = false;
    let mut in_video = false;
    for line in text.lines() {
        let t = line.trim();
        if let Some(rest) = t.strip_prefix("Duration:") {
            p.duration = rest.split(',').next().and_then(clock).unwrap_or(0.0);
        } else if t.starts_with("Stream #") {
            in_video = false;
            if t.contains(" Audio:") {
                p.has_audio = true;
            } else if let Some((_, v)) = t.split_once(" Video:") {
                // Song covers are stored as a "video" with one picture.
                if p.width > 0 || v.contains("(attached pic)") {
                    continue;
                }
                in_video = true;
                for bit in v.split(", ") {
                    let first = bit.split_whitespace().next().unwrap_or("");
                    if let Some((w, h)) = size(first).filter(|_| p.width == 0) {
                        (p.width, p.height) = (w, h);
                        // Old camcorders store squeezed pixels.
                        if let Some((a, b)) = bit.split_once("SAR ").and_then(|(_, r)| r.split_whitespace().next()).and_then(|r| r.split_once(':')) {
                            if let (Ok(a), Ok(b)) = (a.parse::<f64>(), b.parse::<f64>()) {
                                if a > 0.0 && b > 0.0 {
                                    p.width = (w as f64 * a / b).round() as u32;
                                }
                            }
                        }
                    }
                    if let Some(f) = bit.trim().strip_suffix(" fps") {
                        p.fps = f.trim().parse().unwrap_or(0.0);
                    }
                }
                p.hdr = if v.contains("arib-std-b67") {
                    Hdr::Hlg
                } else if v.contains("smpte2084") {
                    Hdr::Pq
                } else {
                    Hdr::None
                };
                p.untagged = p.width.min(p.height) >= 700 && !["bt709", "bt2020", "smpte170m", "bt470bg"].iter().any(|c| v.contains(c));
            }
        } else if in_video && t.contains("rotation of") {
            let deg: f64 = t.split("rotation of").nth(1).and_then(|r| r.split_whitespace().next()).and_then(|r| r.parse().ok()).unwrap_or(0.0);
            turned = (deg.abs().round() as i64) % 180 == 90;
        } else if let Some((k, v)) = t.split_once(" : ").or_else(|| t.split_once(": ")) {
            match k.trim() {
                "com.apple.quicktime.creationdate" => apple = apple.or_else(|| when(v)),
                "creation_time" => created = created.or_else(|| when(v)),
                _ => {}
            }
        }
    }
    if turned {
        std::mem::swap(&mut p.width, &mut p.height);
    }
    p.taken = apple.or(created);
    p
}
