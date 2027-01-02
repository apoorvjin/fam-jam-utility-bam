//! Turning iPhone "HDR" colours into ordinary ones, so clips don't look grey and washed out.
//! The sum is done once for a grid of colours, which FFmpeg then looks up for each pixel.

use std::fmt::Write;
use std::path::Path;

use super::probe::Hdr;
use crate::{Error, Result};

const N: usize = 33;
/// Brightness of plain white in HDR video, in nits.
const WHITE: f64 = 203.0;

fn hlg_scene(v: f64) -> f64 {
    const A: f64 = 0.178_832_77;
    const B: f64 = 0.284_668_92;
    const C: f64 = 0.559_910_73;
    if v <= 0.5 { v * v / 3.0 } else { (((v - C) / A).exp() + B) / 12.0 }
}

fn pq_nits(v: f64) -> f64 {
    const M1: f64 = 0.159_301_757_812_5;
    const M2: f64 = 78.843_75;
    const C1: f64 = 0.835_937_5;
    const C2: f64 = 18.851_562_5;
    const C3: f64 = 18.687_5;
    let p = v.powf(1.0 / M2);
    10_000.0 * ((p - C1).max(0.0) / (C2 - C3 * p)).powf(1.0 / M1)
}

/// One HDR colour as an ordinary one. Everything is 0–1.
pub fn to_sdr(hdr: Hdr, rgb: [f64; 3]) -> [f64; 3] {
    // Light from the screen, where 1 is plain white.
    let lin = match hdr {
        Hdr::None => return rgb,
        Hdr::Hlg => {
            let s = rgb.map(hlg_scene);
            let y = 0.2627 * s[0] + 0.678 * s[1] + 0.0593 * s[2];
            s.map(|c| 1000.0 * y.max(1e-6).powf(0.2) * c / WHITE)
        }
        Hdr::Pq => rgb.map(|c| pq_nits(c) / WHITE),
    };
    // Wide colours to the ordinary range.
    let [r, g, b] = lin;
    let c = [1.6605 * r - 0.5876 * g - 0.0728 * b, -0.1246 * r + 1.1329 * g - 0.0083 * b, -0.0182 * r - 0.1006 * g + 1.1187 * b].map(|c| c.max(0.0));
    // Squeeze what is brighter than white into the top of the range, keeping the hue.
    let top = c[0].max(c[1]).max(c[2]);
    const KNEE: f64 = 0.75;
    let k = if top > KNEE { (KNEE + (1.0 - KNEE) * (1.0 - (-(top - KNEE) / (1.0 - KNEE) / 1.6).exp())) / top } else { 1.0 };
    c.map(|c| (c * k).clamp(0.0, 1.0).powf(1.0 / 2.2))
}

/// Name of the table for this kind of video.
pub fn cube_name(hdr: Hdr) -> &'static str {
    if hdr == Hdr::Pq { "fjub-pq.cube" } else { "fjub-hlg.cube" }
}

/// Write the lookup table into `dir` if it isn't there yet.
pub fn ensure_cube(dir: &Path, hdr: Hdr) -> Result<()> {
    let path = dir.join(cube_name(hdr));
    if hdr == Hdr::None || path.exists() {
        return Ok(());
    }
    std::fs::create_dir_all(dir).map_err(|e| Error::io(dir, e))?;
    let mut s = format!("LUT_3D_SIZE {N}\n");
    let at = |i: usize| i as f64 / (N - 1) as f64;
    for b in 0..N {
        for g in 0..N {
            for r in 0..N {
                let [x, y, z] = to_sdr(hdr, [at(r), at(g), at(b)]);
                let _ = writeln!(s, "{x:.5} {y:.5} {z:.5}");
            }
        }
    }
    crate::paths::write_atomic(&path, s.as_bytes())
}
