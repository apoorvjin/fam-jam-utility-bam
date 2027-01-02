//! Mixing the song with the clips' own sound.

use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};

use super::decode::samples;
use super::Engine;
use crate::{Error, Progress, Result};

pub const RATE: u32 = 48_000;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Music {
    pub path: PathBuf,
    /// Seconds into the song where the video begins.
    pub start: f64,
    /// 0–1.5.
    pub gain: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ClipSound {
    pub path: PathBuf,
    /// Seconds into the clip, and how much of it.
    pub start: f64,
    pub length: f64,
    pub speed: f64,
    /// Seconds into the reel.
    pub at: f64,
    pub gain: f64,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Sound {
    pub music: Option<Music>,
    pub clips: Vec<ClipSound>,
}

/// The finished sound of a reel `total` seconds long: stereo, 48 kHz.
pub fn mix(engine: &Engine, s: &Sound, total: f64, progress: &Progress) -> Result<Vec<f32>> {
    let frames = (total * RATE as f64).round() as usize;
    let mut out = vec![0f32; frames * 2];
    // How much the song steps back while people are heard.
    let mut talk = vec![0f32; frames];
    for (i, c) in s.clips.iter().filter(|c| c.gain > 0.0).enumerate() {
        progress.step(0.5 * i as f32 / s.clips.len() as f32, "Mixing the sound…")?;
        let x = samples(engine, &c.path, c.start, Some(c.length), c.speed, RATE, 2)?;
        let at = (c.at.max(0.0) * RATE as f64) as usize;
        let n = (x.len() / 2).min((c.length / c.speed * RATE as f64) as usize).min(frames.saturating_sub(at));
        let edge = (0.03 * RATE as f64) as usize;
        for k in 0..n {
            let fade = (k.min(n - 1 - k) as f32 / edge as f32).min(1.0);
            for ch in 0..2 {
                out[(at + k) * 2 + ch] += x[k * 2 + ch] * fade * c.gain as f32;
            }
            talk[at + k] = talk[at + k].max((c.gain as f32).min(1.0));
        }
    }
    if let Some(m) = s.music.as_ref().filter(|m| m.gain > 0.0) {
        progress.step(0.6, "Mixing the sound…")?;
        let x = samples(engine, &m.path, m.start, Some(total), 1.0, RATE, 2)?;
        let (fade_in, fade_out) = (0.02 * RATE as f32, 1.2f32.min(total as f32 / 3.0) * RATE as f32);
        let ease = 1.0 / (0.15 * RATE as f32);
        // Look a little ahead, so the song is already quieter when someone speaks.
        let ahead = (0.15 * RATE as f64) as usize;
        let mut low = talk.get(ahead).copied().unwrap_or(0.0);
        let n = (x.len() / 2).min(frames);
        for k in 0..n {
            let aim = talk.get(k + ahead).copied().unwrap_or(0.0).max(talk[k]);
            low += (aim - low).clamp(-ease, ease);
            let edge = (k as f32 / fade_in).min(1.0) * ((n - 1 - k) as f32 / fade_out).min(1.0);
            let g = m.gain as f32 * edge * (1.0 - 0.68 * low);
            out[k * 2] += x[k * 2] * g;
            out[k * 2 + 1] += x[k * 2 + 1] * g;
        }
    }
    // Round off peaks instead of letting them crackle.
    for v in &mut out {
        let a = v.abs();
        if a > 0.85 {
            *v = v.signum() * (0.85 + 0.14 * ((a - 0.85) / 0.14).tanh());
        }
    }
    Ok(out)
}

/// Save samples as a WAV file (16-bit stereo).
pub fn write_wav(x: &[f32], path: &Path) -> Result<()> {
    let len = (x.len() * 2) as u32;
    let mut b = Vec::with_capacity(44 + x.len() * 2);
    b.extend_from_slice(b"RIFF");
    b.extend_from_slice(&(36 + len).to_le_bytes());
    b.extend_from_slice(b"WAVEfmt ");
    b.extend_from_slice(&16u32.to_le_bytes());
    b.extend_from_slice(&1u16.to_le_bytes());
    b.extend_from_slice(&2u16.to_le_bytes());
    b.extend_from_slice(&RATE.to_le_bytes());
    b.extend_from_slice(&(RATE * 4).to_le_bytes());
    b.extend_from_slice(&4u16.to_le_bytes());
    b.extend_from_slice(&16u16.to_le_bytes());
    b.extend_from_slice(b"data");
    b.extend_from_slice(&len.to_le_bytes());
    for v in x {
        b.extend_from_slice(&((v.clamp(-1.0, 1.0) * 32767.0) as i16).to_le_bytes());
    }
    if let Some(d) = path.parent() {
        std::fs::create_dir_all(d).map_err(|e| Error::io(d, e))?;
    }
    crate::paths::write_atomic(path, &b)
}
