//! Reading pictures and sound out of files, as plain pixels and samples.

use std::io::{BufReader, Read};
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdout, Stdio};

use super::hdr::{cube_name, ensure_cube};
use super::probe::Hdr;
use super::{input, Engine};
use crate::{Error, Result};

/// Which pictures to read, and how big.
#[derive(Debug, Clone)]
pub struct Want {
    pub path: PathBuf,
    /// Seconds into the file, and how much of it.
    pub start: f64,
    pub length: f64,
    pub speed: f64,
    pub fps: f64,
    /// The size the whole picture would be…
    pub size: (u32, u32),
    /// …and the part of that to read: left, top, width, height.
    pub cut: Option<(u32, u32, u32, u32)>,
    pub hdr: Hdr,
    pub untagged: bool,
    /// Only look at key pictures: quick, for long videos.
    pub skim: bool,
    /// Where the HDR colour table lives.
    pub work: PathBuf,
}

impl Want {
    pub fn out(&self) -> (u32, u32) {
        self.cut.map(|c| (c.2, c.3)).unwrap_or(self.size)
    }
    fn filters(&self) -> String {
        let mut f = format!("setpts=PTS/{},fps={}:start_time=0,", self.speed, self.fps);
        if let Some((x, y, w, h)) = self.cut {
            // Cut first, so nothing outside is worked on.
            let (fw, fh) = (self.size.0 as f64, self.size.1 as f64);
            f += &format!("crop=iw*{:.6}:ih*{:.6}:iw*{:.6}:ih*{:.6},", w as f64 / fw, h as f64 / fh, x as f64 / fw, y as f64 / fh);
        }
        let (w, h) = self.out();
        match self.hdr {
            Hdr::None => {
                // FFmpeg takes untagged video for old TV colours, which makes HD reds and greens a little off.
                let m = if self.untagged { "in_color_matrix=bt709:" } else { "" };
                f += &format!("scale={w}:{h}:{m}flags=bicubic,format=rgb24");
            }
            _ => f += &format!("scale={w}:{h}:in_color_matrix=bt2020:flags=bicubic,format=gbrp10le,lut3d=file={}:interp=tetrahedral,format=rgb24", cube_name(self.hdr)),
        }
        f
    }
}

/// Pictures in order, one after another. Stops FFmpeg when dropped.
pub struct Frames {
    child: Child,
    out: BufReader<ChildStdout>,
    pub width: u32,
    pub height: u32,
    /// The latest picture (RGB), and its number.
    pub pixels: Vec<u8>,
    pub at: Option<usize>,
    /// Filled first, so a cut-off last picture can't spoil the one being kept.
    spare: Vec<u8>,
    ended: bool,
    /// Started with the graphics chip; kept to start again without it if that gives nothing.
    again: Option<Box<(Engine, Want)>>,
}

impl Frames {
    pub fn open(engine: &Engine, w: &Want) -> Result<Frames> {
        Self::start(engine, w, cfg!(target_os = "macos"))
    }

    pub(crate) fn start(engine: &Engine, w: &Want, chip: bool) -> Result<Frames> {
        let mut c = engine.command();
        c.args(["-v", "error"]);
        if w.hdr != Hdr::None {
            ensure_cube(&w.work, w.hdr)?;
            c.current_dir(&w.work);
        }
        if chip {
            c.args(["-hwaccel", "videotoolbox"]);
        }
        if w.skim {
            c.args(["-skip_frame", "nokey"]);
        }
        c.args(["-ss", &format!("{:.4}", w.start.max(0.0)), "-t", &format!("{:.4}", w.length)]).arg("-i").arg(input(&w.path));
        c.args(["-map", "0:v:0", "-an", "-sn", "-dn", "-vf", &w.filters(), "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"]).stdout(Stdio::piped());
        let mut child = c.spawn().map_err(|e| Error::io(&engine.ffmpeg, e))?;
        let (width, height) = w.out();
        let out = BufReader::with_capacity(1 << 20, child.stdout.take().expect("piped"));
        Ok(Frames { child, out, width, height, pixels: vec![0; (width * height * 3) as usize], spare: vec![0; (width * height * 3) as usize], at: None, ended: false, again: chip.then(|| Box::new((engine.clone(), w.clone()))) })
    }

    /// Move on to the next picture. False at the end (the last one stays).
    pub fn advance(&mut self) -> bool {
        if self.ended {
            return false;
        }
        if self.out.read_exact(&mut self.spare).is_err() {
            if let Some(kept) = self.again.take().filter(|_| self.at.is_none()) {
                // Some Macs' chips can't read some videos; the processor can.
                if let Ok(f) = Self::start(&kept.0, &kept.1, false) {
                    *self = f;
                    return self.advance();
                }
            }
            self.ended = true;
            return false;
        }
        std::mem::swap(&mut self.pixels, &mut self.spare);
        self.at = Some(self.at.map_or(0, |n| n + 1));
        true
    }

    /// Have picture number `n` ready. If the file is shorter than that, its last picture is used.
    pub fn go_to(&mut self, n: usize) -> bool {
        while self.at.is_none_or(|a| a < n) && self.advance() {}
        self.at.is_some()
    }
}

impl Drop for Frames {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

/// Sound as samples from -1 to 1, channels interleaved.
pub fn samples(engine: &Engine, path: &Path, start: f64, length: Option<f64>, speed: f64, rate: u32, channels: u32) -> Result<Vec<f32>> {
    let mut c = engine.command();
    c.args(["-v", "error", "-ss", &format!("{:.4}", start.max(0.0))]);
    if let Some(l) = length {
        c.args(["-t", &format!("{l:.4}")]);
    }
    c.arg("-i").arg(input(path)).args(["-map", "0:a:0", "-vn", "-sn", "-dn"]);
    if (speed - 1.0).abs() > 0.001 {
        // One step changes speed by at most half.
        let mut s = speed;
        let mut f = Vec::new();
        while s < 0.5 {
            f.push("atempo=0.5".to_string());
            s /= 0.5;
        }
        f.push(format!("atempo={s:.5}"));
        c.args(["-af", &f.join(",")]);
    }
    c.args(["-ac", &channels.to_string(), "-ar", &rate.to_string(), "-f", "f32le", "-c:a", "pcm_f32le", "pipe:1"]).stdout(Stdio::piped()).stderr(Stdio::piped());
    let out = c.output().map_err(|e| Error::io(&engine.ffmpeg, e))?;
    if out.stdout.is_empty() && !out.status.success() {
        let name = path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
        return Err(Error::invalid(format!("The sound in “{name}” could not be read.")));
    }
    Ok(out.stdout.as_chunks::<4>().0.iter().map(|b| f32::from_le_bytes(*b)).map(|v| if v.is_finite() { v } else { 0.0 }).collect())
}
