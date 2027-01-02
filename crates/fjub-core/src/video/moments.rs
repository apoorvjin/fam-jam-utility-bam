//! Choosing the parts of a family's photos and videos worth showing.
//!
//! Every picture looked at gets marks for being in focus, well lit, and having faces; videos also for
//! movement, sound (laughing, cheering) and a steady camera. Good stretches become "moments".

use std::path::Path;

use rustface::{Detector, ImageData};
use serde::{Deserialize, Serialize};

use super::decode::{samples, Frames, Want};
use super::scan::{Kind, Media};
use super::Engine;
use crate::{photo, Error, Progress, Result};

/// Part of the cache name: change it when the marks change.
pub const VERSION: u32 = 1;
const LONG_SIDE: u32 = 320;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct Moment {
    /// Seconds into the video. Both 0 for a photo.
    pub start: f64,
    pub end: f64,
    /// The best instant in it.
    pub peak: f64,
    /// 0–1.
    pub score: f64,
    /// What to keep in view when the picture is cropped (0–1 across and down).
    pub x: f64,
    pub y: f64,
    /// Most faces seen at once.
    pub faces: usize,
    pub sharp: f64,
    /// 0 black – 1 white.
    pub light: f64,
    /// 0 still – 1 very lively.
    pub motion: f64,
    /// How much louder than the rest of the clip, 0–1.
    pub sound: f64,
    /// Alike pictures have alike codes (16 hex letters).
    pub look: String,
}

/// What one picture is like.
#[derive(Debug, Clone, Default)]
struct Mark {
    sharp: f64,
    light: f64,
    colour: f64,
    faces: usize,
    face_size: f64,
    at: (f64, f64),
    motion: f64,
    jump: (i32, i32),
    cut: bool,
    look: u64,
}

fn small((w, h): (u32, u32)) -> (u32, u32) {
    let k = LONG_SIDE as f64 / w.max(h).max(1) as f64;
    let even = |v: u32| (((v as f64 * k) / 2.0).round() as u32 * 2).max(16);
    (even(w), even(h))
}

fn grey(rgb: &[u8]) -> Vec<f32> {
    rgb.as_chunks::<3>().0.iter().map(|p| 0.299 * p[0] as f32 + 0.587 * p[1] as f32 + 0.114 * p[2] as f32).collect()
}

/// A code made of which neighbour is brighter, on a 9×8 version of the picture.
fn look_of(g: &[f32], w: usize, h: usize) -> u64 {
    let cell = |cx: usize, cy: usize| {
        let (x0, x1) = (cx * w / 9, ((cx + 1) * w / 9).max(cx * w / 9 + 1));
        let (y0, y1) = (cy * h / 8, ((cy + 1) * h / 8).max(cy * h / 8 + 1));
        let mut s = 0.0;
        for y in y0..y1 {
            s += g[y * w + x0..y * w + x1].iter().sum::<f32>();
        }
        s / ((x1 - x0) * (y1 - y0)) as f32
    };
    let mut code = 0;
    for y in 0..8 {
        for x in 0..8 {
            code = code << 1 | u64::from(cell(x, y) > cell(x + 1, y));
        }
    }
    code
}

fn mark(rgb: &[u8], w: usize, h: usize, eyes: Option<&Detector>) -> (Mark, Vec<f32>) {
    let g = grey(rgb);
    let n = g.len() as f64;
    let mean = g.iter().map(|v| *v as f64).sum::<f64>() / n;
    let spread = (g.iter().map(|v| (*v as f64 - mean).powi(2)).sum::<f64>() / n).max(4.0);
    // Fine detail, compared with how contrasty the picture is. Averages by square, so a sharp person
    // in front of a soft background still counts as sharp.
    const B: usize = 8;
    let (bw, bh) = (w.div_ceil(B), h.div_ceil(B));
    let mut cells = vec![0f64; bw * bh];
    for y in 1..h - 1 {
        for x in 1..w - 1 {
            let i = y * w + x;
            let l = 4.0 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w];
            cells[y / B * bw + x / B] += (l * l) as f64;
        }
    }
    let mut sorted: Vec<f64> = cells.iter().map(|c| c / (B * B) as f64).collect();
    sorted.sort_by(f64::total_cmp);
    let best = &sorted[sorted.len() * 4 / 5..];
    let detail = best.iter().sum::<f64>() / best.len().max(1) as f64;
    let sharp = ((detail / spread.sqrt()).ln() / 4.0).clamp(0.0, 1.0);

    let colour = rgb.as_chunks::<3>().0.iter().map(|p| (*p.iter().max().unwrap() - *p.iter().min().unwrap()) as f64).sum::<f64>() / n / 255.0;
    let mut m = Mark { sharp, light: mean / 255.0, colour, look: look_of(&g, w, h), at: (0.5, 0.5), ..Mark::default() };

    // Where the detail is, pulled toward the middle.
    let total: f64 = cells.iter().sum::<f64>().max(1e-9);
    let cx = cells.iter().enumerate().map(|(i, c)| ((i % bw) as f64 + 0.5) / bw as f64 * c).sum::<f64>() / total;
    let cy = cells.iter().enumerate().map(|(i, c)| ((i / bw) as f64 + 0.5) / bh as f64 * c).sum::<f64>() / total;
    m.at = (0.5 + (cx - 0.5) * 0.6, 0.5 + (cy - 0.5) * 0.6);

    if let Some(d) = eyes {
        let found = d.detect(&ImageData::from_rgb(rgb, w as u32, h as u32));
        let list: Vec<(f64, f64, f64)> = found
            .iter()
            .map(|f| f.bbox())
            .map(|b| (((b.x() + b.width() / 2.0) / w as f32) as f64, ((b.y() + b.height() / 2.0) / h as f32) as f64, (b.width() * b.height()) as f64))
            .collect();
        let area: f64 = list.iter().map(|f| f.2).sum();
        if area > 0.0 {
            m.faces = list.len();
            m.face_size = (area / n).sqrt();
            m.at = (list.iter().map(|f| f.0 * f.2).sum::<f64>() / area, list.iter().map(|f| f.1 * f.2).sum::<f64>() / area);
        }
    }
    (m, g)
}

/// How far the whole picture moved, from its row and column totals.
fn jump(a: &[f32], b: &[f32], w: usize, h: usize) -> (i32, i32) {
    let cols = |g: &[f32]| (0..w).map(|x| (0..h).step_by(2).map(|y| g[y * w + x]).sum::<f32>() / h as f32).collect::<Vec<_>>();
    let rows = |g: &[f32]| (0..h).map(|y| g[y * w..(y + 1) * w].iter().sum::<f32>() / w as f32).collect::<Vec<_>>();
    let best = |a: Vec<f32>, b: Vec<f32>| {
        let most = (a.len() / 8) as i32;
        (-most..=most)
            .min_by(|s, t| {
                let cost = |s: i32| {
                    let (lo, hi) = (s.max(0) as usize, (a.len() as i32 + s.min(0)) as usize);
                    (lo..hi).map(|i| (a[i] - b[(i as i32 - s) as usize]).abs()).sum::<f32>() / (hi - lo) as f32 + 0.002 * s.abs() as f32
                };
                cost(*s).total_cmp(&cost(*t))
            })
            .unwrap_or(0)
    };
    (best(cols(a), cols(b)), best(rows(a), rows(b)))
}

fn lit(light: f64) -> f64 {
    // Good between fairly dark and fairly bright; falls off outside.
    ((light - 0.08) / 0.17).clamp(0.0, 1.0) * ((0.95 - light) / 0.15).clamp(0.0, 1.0)
}

/// Detail only counts if it can be made out.
fn seen(light: f64) -> f64 {
    0.2 + 0.8 * lit(light)
}

/// A photo, as one moment.
pub fn photo_moment(path: &Path) -> Result<(Moment, (u32, u32))> {
    let img = photo::load_oriented(path)?;
    let full = (img.width(), img.height());
    let (w, h) = small(full);
    let rgb = photo::resize_exact(&photo::flatten_alpha(img, [255; 3]), (w, h))?.to_rgb8();
    let (m, _) = mark(&rgb, w as usize, h as usize, Some(&eyes()));
    let face = if m.faces > 0 { 0.6 + (m.face_size * 1.6).min(0.4) } else { 0.0 };
    let score = (0.34 * m.sharp * seen(m.light) + 0.22 * lit(m.light) + 0.14 * (m.colour * 2.5).min(1.0) + 0.30 * face).clamp(0.0, 1.0);
    Ok((Moment { score, x: m.at.0, y: m.at.1, faces: m.faces, sharp: m.sharp, light: m.light, look: format!("{:016x}", m.look), ..Moment::default() }, full))
}

fn eyes() -> Detector {
    let mut d = Detector::new();
    d.set_min_face_size(16);
    d.set_score_threshold(0.7);
    d.set_max_threads(1);
    d
}

/// The best stretches of a video, best first.
pub fn video_moments(engine: &Engine, m: &Media, work: &Path, progress: &Progress) -> Result<Vec<Moment>> {
    let skim = m.duration > 300.0;
    let fps = if skim { 1.0 } else if m.duration > 90.0 { 2.0 } else { 4.0 };
    let (w, h) = small((m.width, m.height));
    let mut frames = Frames::open(
        engine,
        &Want { path: m.path.clone(), start: 0.0, length: m.duration + 1.0, speed: 1.0, fps, size: (w, h), cut: None, hdr: m.hdr, untagged: m.untagged, skim, work: work.to_path_buf() },
    )?;
    let (w, h) = (w as usize, h as usize);
    let eyes = eyes();
    let mut marks: Vec<Mark> = Vec::new();
    let mut before: Option<Vec<f32>> = None;
    while frames.advance() {
        let i = marks.len();
        progress.step((i as f64 / (m.duration * fps).max(1.0)) as f32, "Choosing the best moments…")?;
        let look_for_faces = i.is_multiple_of((fps / 2.0).max(1.0) as usize);
        let (mut k, g) = mark(&frames.pixels, w, h, look_for_faces.then_some(&eyes));
        if let Some(b) = &before {
            k.jump = jump(b, &g, w, h);
            let (dx, dy) = k.jump;
            // What moved apart from the camera itself.
            let (mut sum, mut raw, mut n) = (0.0, 0.0, 0.0f64);
            for y in (h / 8..h - h / 8).step_by(2) {
                for x in (w / 8..w - w / 8).step_by(2) {
                    let j = ((y as i32 - dy) as usize) * w + (x as i32 - dx) as usize;
                    sum += (b[y * w + x] - g[j]).abs() as f64;
                    raw += (b[y * w + x] - g[y * w + x]).abs() as f64;
                    n += 1.0;
                }
            }
            k.motion = sum.min(raw) / n / 255.0;
            k.cut = k.motion > 0.16 && (k.look ^ marks[i - 1].look).count_ones() > 18;
        }
        if !look_for_faces {
            if let Some(p) = marks.last().filter(|p| p.faces > 0 && !k.cut) {
                (k.faces, k.face_size, k.at) = (p.faces, p.face_size, p.at);
            }
        }
        before = Some(g);
        marks.push(k);
    }
    if marks.is_empty() {
        return Err(Error::invalid("This video could not be read."));
    }
    let loud = if m.has_audio { loudness(engine, m, marks.len(), fps).unwrap_or_default() } else { Vec::new() };
    Ok(pick(&marks, &loud, fps, m.duration))
}

/// How far each step stands out from the clip's usual loudness, 0–1.
fn loudness(engine: &Engine, m: &Media, n: usize, fps: f64) -> Result<Vec<f64>> {
    let rate = 8000;
    let x = samples(engine, &m.path, 0.0, Some(m.duration), 1.0, rate, 1)?;
    let step = (rate as f64 / fps) as usize;
    let db: Vec<f64> = (0..n)
        .map(|i| x.get(i * step..((i + 1) * step).min(x.len())).filter(|s| !s.is_empty()).map_or(-70.0, |s| {
            let r = (s.iter().map(|v| (*v as f64).powi(2)).sum::<f64>() / s.len() as f64).sqrt();
            20.0 * r.max(3e-4).log10()
        }))
        .collect();
    let mut s = db.clone();
    s.sort_by(f64::total_cmp);
    let usual = s[s.len() / 2];
    Ok(db.iter().map(|d| if *d < -45.0 { 0.0 } else { ((d - usual) / 12.0).clamp(0.0, 1.0) }).collect())
}

fn pick(marks: &[Mark], loud: &[f64], fps: f64, duration: f64) -> Vec<Moment> {
    let n = marks.len();
    let span = ((3.0 * fps).round() as usize).clamp(1, n);
    let sound = |i: usize| loud.get(i).copied().unwrap_or(0.0);
    let good = |k: &Mark| {
        let face = if k.faces > 0 { 0.6 + (k.face_size * 1.6).min(0.4) } else { 0.0 };
        0.30 * k.sharp * seen(k.light) + 0.18 * lit(k.light) + 0.08 * (k.colour * 2.5).min(1.0) + 0.26 * face
    };
    let lively = |v: f64| (v / 0.05).min(1.0);
    let window = |a: usize| {
        let s = &marks[a..a + span];
        let mean = |f: &dyn Fn(&Mark) -> f64| s.iter().map(f).sum::<f64>() / span as f64;
        let motion = mean(&|k| lively(k.motion));
        let noise = (a..a + span).map(sound).sum::<f64>() / span as f64;
        // A camera being waved about changes direction all the time; a slow pan does not.
        let shake = s.windows(2).skip(1).map(|p| ((p[1].jump.0 - p[0].jump.0).abs() + (p[1].jump.1 - p[0].jump.1).abs()) as f64).sum::<f64>() / span as f64;
        let cut = s.iter().skip(1).any(|k| k.cut);
        let score = mean(&good) + 0.10 * motion + 0.08 * noise - (shake / 40.0).min(0.25) - if cut { 0.3 } else { 0.0 };
        (score.clamp(0.0, 1.0), motion, noise)
    };
    let step = ((fps / 2.0).round() as usize).max(1);
    let mut all: Vec<(usize, (f64, f64, f64))> = (0..=n - span).step_by(step).map(|a| (a, window(a))).collect();
    all.sort_by(|a, b| b.1 .0.total_cmp(&a.1 .0).then(a.0.cmp(&b.0)));
    let most = ((duration / 4.0).ceil() as usize).clamp(1, 12);
    let mut taken: Vec<usize> = Vec::new();
    let mut out = Vec::new();
    for (a, (score, motion, noise)) in all {
        if out.len() >= most {
            break;
        }
        if taken.iter().any(|t| t.abs_diff(a) < span) {
            continue;
        }
        taken.push(a);
        let s = &marks[a..a + span];
        // Keep the busiest view in frame: where the faces are, or the detail if there are none.
        let seen: Vec<&Mark> = if s.iter().any(|k| k.faces > 0) { s.iter().filter(|k| k.faces > 0).collect() } else { s.iter().collect() };
        let mid = |f: &dyn Fn(&Mark) -> f64| { let mut v: Vec<f64> = seen.iter().map(|k| f(k)).collect(); v.sort_by(f64::total_cmp); v[v.len() / 2] };
        let peak = (0..span).max_by(|i, j| { let q = |i: usize| good(&s[i]) + 0.1 * lively(s[i].motion) + 0.1 * sound(a + i); q(*i).total_cmp(&q(*j)) }).unwrap_or(0);
        let start = a as f64 / fps;
        out.push(Moment {
            start,
            end: ((a + span) as f64 / fps).min(duration),
            peak: start + peak as f64 / fps,
            score,
            x: mid(&|k| k.at.0),
            y: mid(&|k| k.at.1),
            faces: s.iter().map(|k| k.faces).max().unwrap_or(0),
            sharp: s.iter().map(|k| k.sharp).sum::<f64>() / span as f64,
            light: s.iter().map(|k| k.light).sum::<f64>() / span as f64,
            motion,
            sound: noise,
            look: format!("{:016x}", s[span / 2].look),
        });
    }
    out
}

/// What a file has to offer. iPhone photos must be turned into JPEG first.
pub fn moments(engine: &Engine, m: &Media, work: &Path, progress: &Progress) -> Result<Vec<Moment>> {
    match m.kind {
        Kind::Photo => Ok(vec![photo_moment(&m.path)?.0]),
        Kind::Video => video_moments(engine, m, work, progress),
    }
}
