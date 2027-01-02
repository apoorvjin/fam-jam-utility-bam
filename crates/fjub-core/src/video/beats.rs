//! Finding the beat of a song, so cuts can land on it.

use std::path::Path;

use realfft::RealFftPlanner;
use serde::{Deserialize, Serialize};

use super::{decode, Engine};
use crate::{Error, Progress, Result};

const RATE: u32 = 22_050;
const HOP: usize = 256;
const WINDOW: usize = 1024;
/// Songs longer than this are only looked at up to here.
const LONGEST: f64 = 12.0 * 60.0;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct Song {
    pub duration: f64,
    pub bpm: f64,
    /// Seconds of every beat.
    pub beats: Vec<f64>,
    /// How lively the song is at each beat, 0–1.
    pub energy: Vec<f64>,
    /// Which beat of the first four is the strong one ("ONE two three four").
    pub strong: usize,
    /// A good place to start: where the liveliest stretch begins, on a strong beat.
    pub start: f64,
    /// Loudness over the whole song, for drawing it (0–1).
    pub wave: Vec<f32>,
}

pub fn listen(engine: &Engine, path: &Path, progress: &Progress) -> Result<Song> {
    progress.step(0.1, "Listening to the song…")?;
    let x = decode::samples(engine, path, 0.0, Some(LONGEST), 1.0, RATE, 1)?;
    if x.len() < RATE as usize * 3 {
        return Err(Error::invalid("That song is too short. Pick one that lasts at least a few seconds."));
    }
    progress.step(0.6, "Finding the beat…")?;
    Ok(find(&x, RATE))
}

/// How much new sound starts at each step; the same for the low notes only (drums, bass).
fn onsets(x: &[f32]) -> (Vec<f32>, Vec<f32>) {
    let fft = RealFftPlanner::<f32>::new().plan_fft_forward(WINDOW);
    let shape: Vec<f32> = (0..WINDOW).map(|i| 0.5 - 0.5 * (2.0 * std::f32::consts::PI * i as f32 / WINDOW as f32).cos()).collect();
    let mut buf = fft.make_input_vec();
    let mut spec = fft.make_output_vec();
    let mut before = vec![0f32; WINDOW / 2 + 1];
    let (mut all, mut low) = (Vec::new(), Vec::new());
    let low_end = (160.0 * WINDOW as f32 / RATE as f32).ceil() as usize;
    for (n, w) in x.windows(WINDOW).step_by(HOP).enumerate() {
        for i in 0..WINDOW {
            buf[i] = w[i] * shape[i];
        }
        let _ = fft.process(&mut buf, &mut spec);
        let (mut a, mut l) = (0.0, 0.0);
        for (i, c) in spec.iter().enumerate() {
            let m = (1.0 + 50.0 * c.norm()).ln();
            let d = (m - before[i]).max(0.0);
            a += d;
            if i <= low_end {
                l += d;
            }
            before[i] = m;
        }
        // The very first step has nothing before it to compare with.
        all.push(if n == 0 { 0.0 } else { a });
        low.push(if n == 0 { 0.0 } else { l });
    }
    (settle(all), settle(low))
}

/// Take away the slowly changing level, leaving the hits, at a standard size.
fn settle(v: Vec<f32>) -> Vec<f32> {
    let mut sum = vec![0f64; v.len() + 1];
    for (i, x) in v.iter().enumerate() {
        sum[i + 1] = sum[i] + *x as f64;
    }
    let mut out: Vec<f32> = (0..v.len())
        .map(|i| {
            let (a, b) = (i.saturating_sub(20), (i + 20).min(v.len()));
            (v[i] as f64 - (sum[b] - sum[a]) / (b - a) as f64).max(0.0) as f32
        })
        .collect();
    let mean = out.iter().sum::<f32>() / out.len().max(1) as f32;
    let sd = (out.iter().map(|x| (x - mean).powi(2)).sum::<f32>() / out.len().max(1) as f32).sqrt().max(1e-6);
    out.iter_mut().for_each(|x| *x /= sd);
    out
}

/// Steps from one beat to the next.
fn period(o: &[f32], per_sec: f64) -> f64 {
    let mean = o.iter().sum::<f32>() / o.len() as f32;
    let z: Vec<f32> = o.iter().map(|x| x - mean).collect();
    let most = ((per_sec * 60.0 / 70.0) * 4.0) as usize + 2;
    let same: Vec<f64> = (0..most.min(z.len() - 1)).map(|lag| z.iter().zip(&z[lag..]).map(|(a, b)| (a * b) as f64).sum::<f64>() / (z.len() - lag) as f64).collect();
    let at = |v: f64| {
        let i = v as usize;
        if i + 1 >= same.len() { 0.0 } else { same[i] + (same[i + 1] - same[i]) * v.fract() }
    };
    let (mut best, mut top) = (per_sec * 0.5, f64::MIN);
    let mut lag = per_sec * 60.0 / 180.0;
    while lag < per_sec * 60.0 / 70.0 {
        let fit: f64 = (1..=4).map(|k| at(lag * k as f64)).sum();
        // People tap along at around 120 a minute, so prefer that to half or double.
        let usual = (-0.5 * ((60.0 * per_sec / lag / 120.0).log2() / 0.7).powi(2)).exp();
        if fit * usual > top {
            (best, top) = (lag, fit * usual);
        }
        lag += 0.25;
    }
    best
}

pub(crate) fn find(x: &[f32], rate: u32) -> Song {
    let per_sec = rate as f64 / HOP as f64;
    let (o, low) = onsets(x);
    let p = period(&o, per_sec);

    // The run of beats that best matches the hits while keeping a steady pace.
    let n = o.len();
    let mut score = o.clone();
    let mut from = vec![usize::MAX; n];
    let pace: Vec<f32> = (0..=(2.0 * p) as usize + 1).map(|d| if d == 0 { f32::MIN } else { -60.0 * ((d as f64 / p).ln() as f32).powi(2) }).collect();
    for i in 0..n {
        let (a, b) = ((p / 2.0) as usize, (2.0 * p) as usize);
        let mut top = f32::MIN;
        for d in a.max(1)..=b.min(i) {
            let s = score[i - d] + pace[d];
            if s > top {
                top = s;
                from[i] = i - d;
            }
        }
        if top > 0.0 { score[i] = o[i] + top } else { from[i] = usize::MAX }
    }
    let tail = n.saturating_sub(p as usize);
    let mut i = (tail..n).max_by(|a, b| score[*a].total_cmp(&score[*b])).unwrap_or(0);
    let mut steps = vec![i];
    while from[i] != usize::MAX {
        i = from[i];
        steps.push(i);
    }
    steps.reverse();

    // A hit shows once it is well inside the window, a little after the window's start.
    let sec = |i: usize| (i as f64 * HOP as f64 + WINDOW as f64 * 0.62) / rate as f64;
    let duration = x.len() as f64 / rate as f64;
    let beats: Vec<f64> = steps.iter().map(|i| sec(*i)).filter(|t| *t < duration).collect();
    let gaps: Vec<f64> = { let mut g: Vec<f64> = beats.windows(2).map(|w| w[1] - w[0]).collect(); g.sort_by(f64::total_cmp); g };
    let bpm = gaps.get(gaps.len() / 2).map_or(60.0 * per_sec / p, |_| {
        // The middle half, averaged: steadier than one gap, and not fooled by a pause.
        let mid = &gaps[gaps.len() / 4..(gaps.len() * 3 / 4).max(gaps.len() / 4 + 1)];
        60.0 * mid.len() as f64 / mid.iter().sum::<f64>()
    });

    // The strong beat of the four has the most low notes.
    let mut weight = [0f64; 4];
    for (k, s) in steps.iter().enumerate() {
        let hit = (s.saturating_sub(2)..(s + 3).min(n)).map(|j| low[j]).fold(0f32, f32::max);
        weight[k % 4] += hit as f64;
    }
    let strong = (0..4).max_by(|a, b| weight[*a].total_cmp(&weight[*b])).unwrap_or(0);

    let energy = energy(x, rate, &beats);
    let start = liveliest(&beats, &energy, strong, duration);
    Song { duration, bpm, strong, start, wave: wave(x, 600), energy, beats }
}

fn rms(x: &[f32]) -> f64 {
    (x.iter().map(|v| (*v as f64).powi(2)).sum::<f64>() / x.len().max(1) as f64).sqrt()
}

fn energy(x: &[f32], rate: u32, beats: &[f64]) -> Vec<f64> {
    let loud: Vec<f64> = (0..beats.len())
        .map(|i| {
            // Over two bars, so one loud note doesn't count as a lively part.
            let a = beats[i.saturating_sub(4)];
            let b = beats[(i + 4).min(beats.len() - 1)].max(a + 0.5);
            rms(&x[((a * rate as f64) as usize).min(x.len())..((b * rate as f64) as usize).min(x.len())])
        })
        .collect();
    let (lo, hi) = loud.iter().fold((f64::MAX, 0f64), |(l, h), v| (l.min(*v), h.max(*v)));
    loud.iter().map(|v| if hi - lo < 1e-6 { 0.5 } else { (v - lo) / (hi - lo) }).collect()
}

/// Where the best half minute begins. Ties go to the earlier one.
fn liveliest(beats: &[f64], energy: &[f64], strong: usize, duration: f64) -> f64 {
    let (mut best, mut top) = (beats.first().copied().unwrap_or(0.0), f64::MIN);
    for i in (strong..beats.len()).step_by(4) {
        if i > strong && beats[i] + 30.0 > duration {
            break;
        }
        let end = beats.partition_point(|t| *t < beats[i] + 30.0);
        let mean = energy[i..end].iter().sum::<f64>() / (end - i).max(1) as f64;
        // A part that begins with a lift ("the drop") is better than joining halfway.
        let lift = if i >= 4 { energy[(i + 2).min(energy.len() - 1)] - energy[i - 4] } else { 0.0 };
        let s = mean + 0.35 * lift - 0.0005 * beats[i];
        if s > top + 1e-9 {
            (best, top) = (beats[i], s);
        }
    }
    best
}

fn wave(x: &[f32], n: usize) -> Vec<f32> {
    let step = (x.len() / n).max(1);
    let v: Vec<f32> = x.chunks(step).take(n).map(|c| rms(c) as f32).collect();
    let top = v.iter().copied().fold(1e-6, f32::max);
    v.iter().map(|a| (a / top * 1000.0).round() / 1000.0).collect()
}
