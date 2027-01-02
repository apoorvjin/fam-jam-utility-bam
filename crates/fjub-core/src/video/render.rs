//! Putting a reel together. The window works out what is where in every picture (the preview draws
//! from the same list); this reads the clips, draws the pictures at full size and writes the video.

use std::collections::HashMap;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::process::Stdio;

use fast_image_resize as fr;
use serde::{Deserialize, Serialize};

use super::decode::{Frames, Want};
use super::scan::{Kind, Media};
use super::sound::{mix, write_wav, Sound};
use super::Engine;
use crate::{paths, photo, Error, Progress, Result};

/// Left, top, width, height. For a source: parts of the upright picture (0–1). For a place: parts of the reel.
pub type Rect = [f64; 4];

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Source {
    pub media: Media,
    /// Seconds into the video where this clip begins, and how much of it is used.
    pub start: f64,
    pub length: f64,
    pub speed: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(untagged)]
pub enum Layer {
    /// Picture number `f` of clip `s`, its part `c`, drawn at `d`, `a` solid (0–1), `b` blurred.
    Clip {
        s: usize,
        f: usize,
        c: Rect,
        d: Rect,
        a: f64,
        #[serde(default)]
        b: bool,
    },
    /// A title or sticker.
    Over { o: usize, d: Rect, a: f64 },
    /// A plain colour over everything so far.
    Fill { k: [u8; 3], a: f64 },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Plan {
    pub width: u32,
    pub height: u32,
    pub fps: f64,
    pub sources: Vec<Source>,
    /// See-through pictures (PNG) with the titles and stickers.
    pub overlays: Vec<PathBuf>,
    /// What to draw for each picture of the reel, back to front.
    pub frames: Vec<Vec<Layer>>,
    pub sound: Sound,
}

/// What a clip needs: how big the whole picture should be, and which part of that is ever shown.
struct Need {
    full: (u32, u32),
    /// Left, top, width, height in pixels of `full`.
    cut: (u32, u32, u32, u32),
    first: usize,
    last: usize,
    /// The same part is shown all through, so pixels can be copied as they are.
    still: bool,
}

fn even_up(v: f64) -> u32 {
    (v / 2.0).ceil() as u32 * 2
}

fn needs(p: &Plan) -> Result<HashMap<usize, Need>> {
    struct Seen {
        scale: (f64, f64),
        area: Rect,
        first: usize,
        last: usize,
        one: Option<Rect>,
        still: bool,
    }
    let mut seen: HashMap<usize, Seen> = HashMap::new();
    for (n, layers) in p.frames.iter().enumerate() {
        for l in layers {
            let Layer::Clip { s, c, d, b, .. } = l else { continue };
            if *s >= p.sources.len() || c[2] <= 0.0 || c[3] <= 0.0 || c.iter().chain(d).any(|v| !v.is_finite()) {
                return Err(Error::invalid("This video's plan has a mistake in it. Please try again."));
            }
            let e = seen.entry(*s).or_insert(Seen { scale: (0.0, 0.0), area: [1.0, 1.0, 0.0, 0.0], first: n, last: n, one: None, still: true });
            e.last = n;
            e.area = [e.area[0].min(c[0]), e.area[1].min(c[1]), e.area[2].max(c[0] + c[2]), e.area[3].max(c[1] + c[3])];
            if !b {
                e.scale = (e.scale.0.max(d[2] * p.width as f64 / c[2]), e.scale.1.max(d[3] * p.height as f64 / c[3]));
                e.still &= e.one.is_none_or(|o| o == *c);
                e.one = Some(*c);
            }
        }
    }
    Ok(seen
        .into_iter()
        .map(|(i, e)| {
            let m = &p.sources[i].media;
            let (w, h) = (m.width.max(2) as f64, m.height.max(2) as f64);
            // As big as it is shown, but never bigger than it was filmed: enlarging happens when drawing.
            let k = (e.scale.0 / w).max(e.scale.1 / h).clamp(0.02, 1.0);
            let full = (even_up(w * k), even_up(h * k));
            let x0 = ((e.area[0].max(0.0) * full.0 as f64).round() as u32).min(full.0 - 2);
            let y0 = ((e.area[1].max(0.0) * full.1 as f64).round() as u32).min(full.1 - 2);
            let x1 = ((e.area[2].min(1.0) * full.0 as f64).round() as u32).clamp(x0 + 2, full.0);
            let y1 = ((e.area[3].min(1.0) * full.1 as f64).round() as u32).clamp(y0 + 2, full.1);
            (i, Need { full, cut: (x0, y0, x1 - x0, y1 - y0), first: e.first, last: e.last, still: e.still })
        })
        .collect())
}

enum Open {
    Photo(Vec<u8>),
    Video(Frames),
}

impl Open {
    fn pixels(&self) -> &[u8] {
        match self {
            Open::Photo(p) => p,
            Open::Video(f) => &f.pixels,
        }
    }
}

fn open(engine: &Engine, s: &Source, n: &Need, fps: f64, work: &Path) -> Result<Open> {
    match s.media.kind {
        Kind::Photo => {
            let img = photo::flatten_alpha(photo::load_oriented(&s.media.path)?, [255; 3]);
            let img = photo::resize_exact(&img, n.full)?;
            let (x, y, w, h) = n.cut;
            Ok(Open::Photo(img.crop_imm(x, y, w, h).to_rgb8().into_raw()))
        }
        Kind::Video => Ok(Open::Video(Frames::open(
            engine,
            &Want {
                path: s.media.path.clone(),
                start: s.start,
                // A little extra, so rounding never leaves the last picture missing.
                length: s.length + 0.25 * s.speed.max(0.25),
                speed: s.speed,
                fps,
                size: n.full,
                cut: Some(n.cut),
                hdr: s.media.hdr,
                untagged: s.media.untagged,
                skim: false,
                work: work.to_path_buf(),
            },
        )?)),
    }
}

/// An RGB picture being drawn on.
struct Canvas {
    w: usize,
    h: usize,
    px: Vec<u8>,
    resizer: fr::Resizer,
    spare: Vec<u8>,
}

/// An RGB picture drawn from.
#[derive(Clone, Copy)]
struct Art<'a> {
    w: usize,
    h: usize,
    px: &'a [u8],
}

impl Canvas {
    fn new(w: u32, h: u32) -> Canvas {
        Canvas { w: w as usize, h: h as usize, px: vec![0; (w * h * 3) as usize], resizer: fr::Resizer::new(), spare: Vec::new() }
    }

    /// Draw `part` (in pixels of `art`) at `place` (in pixels of the canvas).
    fn draw(&mut self, art: Art, part: Rect, place: Rect, alpha: f64, exact: bool) -> Result<()> {
        // Only what falls inside the canvas, on whole pixels.
        let (x0, y0) = (place[0].round().max(0.0), place[1].round().max(0.0));
        let (x1, y1) = ((place[0] + place[2]).round().min(self.w as f64), (place[1] + place[3]).round().min(self.h as f64));
        if x1 <= x0 || y1 <= y0 || alpha <= 0.002 {
            return Ok(());
        }
        let (kx, ky) = (part[2] / place[2], part[3] / place[3]);
        let mut sx = part[0] + (x0 - place[0]) * kx;
        let mut sy = part[1] + (y0 - place[1]) * ky;
        let (mut sw, mut sh) = ((x1 - x0) * kx, (y1 - y0) * ky);
        sx = sx.clamp(0.0, art.w as f64 - 1.0);
        sy = sy.clamp(0.0, art.h as f64 - 1.0);
        sw = sw.clamp(0.5, art.w as f64 - sx);
        sh = sh.clamp(0.5, art.h as f64 - sy);
        let (x0, y0, w, h) = (x0 as usize, y0 as usize, (x1 - x0) as usize, (y1 - y0) as usize);

        let same = exact && (sw - w as f64).abs() < 1.5 && (sh - h as f64).abs() < 1.5;
        let (ox, oy) = (sx.round() as usize, sy.round() as usize);
        if same && ox + w <= art.w && oy + h <= art.h {
            for y in 0..h {
                let from = &art.px[((oy + y) * art.w + ox) * 3..][..w * 3];
                blend(&mut self.px[((y0 + y) * self.w + x0) * 3..][..w * 3], from, alpha);
            }
            return Ok(());
        }
        let bad = |e: &dyn std::fmt::Display| Error::Image(e.to_string());
        let src = fr::images::ImageRef::new(art.w as u32, art.h as u32, art.px, fr::PixelType::U8x3).map_err(|e| bad(&e))?;
        let how = fr::ResizeOptions::new().resize_alg(fr::ResizeAlg::Convolution(fr::FilterType::CatmullRom)).crop(sx, sy, sw, sh);
        let whole = w == self.w && h == self.h && alpha >= 0.998;
        if whole {
            let mut dst = fr::images::Image::from_slice_u8(w as u32, h as u32, &mut self.px, fr::PixelType::U8x3).map_err(|e| bad(&e))?;
            return self.resizer.resize(&src, &mut dst, &how).map_err(|e| bad(&e));
        }
        self.spare.resize(w * h * 3, 0);
        let mut dst = fr::images::Image::from_slice_u8(w as u32, h as u32, &mut self.spare, fr::PixelType::U8x3).map_err(|e| bad(&e))?;
        self.resizer.resize(&src, &mut dst, &how).map_err(|e| bad(&e))?;
        for y in 0..h {
            blend(&mut self.px[((y0 + y) * self.w + x0) * 3..][..w * 3], &self.spare[y * w * 3..][..w * 3], alpha);
        }
        Ok(())
    }

    /// A soft, slightly darker copy, for behind a picture that doesn't fill the frame.
    fn draw_soft(&mut self, art: Art, part: Rect, place: Rect, alpha: f64) -> Result<()> {
        let bad = |e: &dyn std::fmt::Display| Error::Image(e.to_string());
        let (w, h) = if self.w > self.h { (32, (32 * self.h / self.w).max(4)) } else { ((32 * self.w / self.h).max(4), 32) };
        let src = fr::images::ImageRef::new(art.w as u32, art.h as u32, art.px, fr::PixelType::U8x3).map_err(|e| bad(&e))?;
        let (l, t) = (part[0].clamp(0.0, art.w as f64 - 1.0), part[1].clamp(0.0, art.h as f64 - 1.0));
        let how = fr::ResizeOptions::new().resize_alg(fr::ResizeAlg::Convolution(fr::FilterType::Gaussian)).crop(l, t, part[2].min(art.w as f64 - l), part[3].min(art.h as f64 - t));
        let mut tiny = vec![0u8; w * h * 3];
        let mut dst = fr::images::Image::from_slice_u8(w as u32, h as u32, &mut tiny, fr::PixelType::U8x3).map_err(|e| bad(&e))?;
        self.resizer.resize(&src, &mut dst, &how).map_err(|e| bad(&e))?;
        tiny.iter_mut().for_each(|v| *v = (*v as f32 * 0.7) as u8);
        self.draw(Art { w, h, px: &tiny }, [0.0, 0.0, w as f64, h as f64], place, alpha, false)
    }

    fn fill(&mut self, k: [u8; 3], alpha: f64) {
        let a = (alpha.clamp(0.0, 1.0) * 256.0) as u32;
        for p in self.px.as_chunks_mut::<3>().0 {
            for (v, c) in p.iter_mut().zip(k) {
                *v = ((*v as u32 * (256 - a) + c as u32 * a) >> 8) as u8;
            }
        }
    }

    /// Draw a see-through picture.
    fn over(&mut self, art: &image::RgbaImage, place: Rect, alpha: f64) -> Result<()> {
        let (w, h) = (place[2].round().max(1.0) as u32, place[3].round().max(1.0) as u32);
        let scaled;
        let art = if art.width().abs_diff(w) <= 1 && art.height().abs_diff(h) <= 1 {
            art
        } else {
            scaled = photo::resize_exact(&image::DynamicImage::ImageRgba8(art.clone()), (w.min(8192), h.min(8192)))?.to_rgba8();
            &scaled
        };
        let (ox, oy) = (place[0].round() as i64, place[1].round() as i64);
        let a = (alpha.clamp(0.0, 1.0) * 256.0) as u32;
        let (aw, ah) = (art.width() as i64, art.height() as i64);
        let (x0, x1) = ((-ox).max(0), (self.w as i64 - ox).min(aw));
        for y in (-oy).max(0)..(self.h as i64 - oy).min(ah) {
            if x1 <= x0 {
                break;
            }
            let from = &art.as_raw()[((y * aw + x0) * 4) as usize..((y * aw + x1) * 4) as usize];
            let to = (((oy + y) * self.w as i64 + ox + x0) * 3) as usize;
            for (p, q) in self.px[to..].as_chunks_mut::<3>().0.iter_mut().zip(from.as_chunks::<4>().0) {
                let t = (q[3] as u32 * a) >> 8;
                if t > 0 {
                    for c in 0..3 {
                        p[c] = ((p[c] as u32 * (255 - t) + q[c] as u32 * t + 127) / 255) as u8;
                    }
                }
            }
        }
        Ok(())
    }
}

fn blend(to: &mut [u8], from: &[u8], alpha: f64) {
    if alpha >= 0.998 {
        to.copy_from_slice(from);
        return;
    }
    let a = (alpha.clamp(0.0, 1.0) * 256.0) as u32;
    for (t, f) in to.iter_mut().zip(from) {
        *t = ((*t as u32 * (256 - a) + *f as u32 * a) >> 8) as u8;
    }
}

/// Reads clips and draws pictures, one after another.
struct Painter<'a> {
    engine: &'a Engine,
    plan: &'a Plan,
    work: &'a Path,
    needs: HashMap<usize, Need>,
    open: HashMap<usize, Open>,
    overlays: Vec<image::RgbaImage>,
    canvas: Canvas,
}

impl<'a> Painter<'a> {
    fn new(engine: &'a Engine, plan: &'a Plan, work: &'a Path) -> Result<Self> {
        if plan.width < 16 || plan.height < 16 || plan.width > 4096 || plan.height > 4096 || plan.frames.is_empty() || !(1.0..=120.0).contains(&plan.fps) {
            return Err(Error::invalid("Add at least one photo or video first."));
        }
        let overlays = plan.overlays.iter().map(|p| Ok(image::load_from_memory(&paths::read(p)?)?.to_rgba8())).collect::<Result<_>>()?;
        Ok(Painter { engine, plan, work, needs: needs(plan)?, open: HashMap::new(), overlays, canvas: Canvas::new(plan.width, plan.height) })
    }

    fn paint(&mut self, n: usize) -> Result<&[u8]> {
        let p = self.plan;
        let (w, h) = (p.width as f64, p.height as f64);
        let covers = |l: &Layer| matches!(l, Layer::Clip { d, a, .. } if *a >= 0.998 && d[0] <= 0.0 && d[1] <= 0.0 && d[0] + d[2] >= 0.9999 && d[1] + d[3] >= 0.9999);
        if !p.frames[n].first().is_some_and(covers) {
            self.canvas.px.fill(0);
        }
        for l in &p.frames[n] {
            match l {
                Layer::Fill { k, a } => self.canvas.fill(*k, *a),
                Layer::Over { o, d, a } => {
                    let art = self.overlays.get(*o).ok_or_else(|| Error::invalid("A title is missing. Please try again."))?;
                    self.canvas.over(art, [d[0] * w, d[1] * h, d[2] * w, d[3] * h], *a)?;
                }
                Layer::Clip { s, f, c, d, a, b } => {
                    let need = &self.needs[s];
                    if !self.open.contains_key(s) {
                        self.open.insert(*s, open(self.engine, &p.sources[*s], need, p.fps, self.work)?);
                    }
                    let o = self.open.get_mut(s).expect("just opened");
                    if let Open::Video(v) = o {
                        if !v.go_to(*f) {
                            let name = p.sources[*s].media.path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
                            return Err(Error::invalid(format!("“{name}” could not be read. Swap that clip for another one and try again.")));
                        }
                    }
                    let (fw, fh) = (need.full.0 as f64, need.full.1 as f64);
                    let (cx, cy, cw, ch) = need.cut;
                    let art = Art { w: cw as usize, h: ch as usize, px: o.pixels() };
                    let part = [c[0] * fw - cx as f64, c[1] * fh - cy as f64, c[2] * fw, c[3] * fh];
                    let place = [d[0] * w, d[1] * h, d[2] * w, d[3] * h];
                    if *b { self.canvas.draw_soft(art, part, place, *a)? } else { self.canvas.draw(art, part, place, *a, need.still)? }
                }
            }
        }
        // Done with clips that don't appear again.
        let needs = &self.needs;
        self.open.retain(|s, _| needs[s].last > n);
        // Start reading the next clip before its turn, so it is ready in time.
        for (s, need) in needs.iter().filter(|(_, x)| x.first == n + 20) {
            self.open.insert(*s, open(self.engine, &p.sources[*s], need, p.fps, self.work)?);
        }
        Ok(&self.canvas.px)
    }
}

/// One finished picture of the reel, for checking.
pub fn picture(engine: &Engine, plan: &Plan, n: usize, work: &Path) -> Result<image::RgbImage> {
    let mut one = plan.clone();
    one.frames = vec![plan.frames.get(n).cloned().ok_or_else(|| Error::invalid("No such picture"))?];
    let mut p = Painter::new(engine, &one, work)?;
    let px = p.paint(0)?.to_vec();
    image::RgbImage::from_raw(plan.width, plan.height, px).ok_or_else(|| Error::invalid("bad picture size"))
}

/// Make the video file.
pub fn render(engine: &Engine, plan: &Plan, out: &Path, work: &Path, progress: &Progress) -> Result<()> {
    progress.step(0.0, "Getting ready…")?;
    std::fs::create_dir_all(work).map_err(|e| Error::io(work, e))?;
    let (writer, options) = engine.h264()?;
    let mut painter = Painter::new(engine, plan, work)?;
    let total = plan.frames.len() as f64 / plan.fps;

    let tag = super::preview::key(out, &format!("{:?}", std::time::SystemTime::now()));
    let wav = work.join(format!("{tag}.wav"));
    // Written next to where it goes, and only given its name once it is complete.
    let part = out.with_file_name(format!(".{tag}.part.mp4"));
    let _clean = Clean(vec![wav.clone(), part.clone()]);
    if let Some(d) = out.parent() {
        std::fs::create_dir_all(d).map_err(|e| Error::io(d, e))?;
    }

    let heard = plan.sound.music.is_some() || plan.sound.clips.iter().any(|c| c.gain > 0.0);
    // A silent track is kept in: some apps refuse videos with no sound at all.
    let sound = if heard { mix(engine, &plan.sound, total, &progress.part(0.0, 0.08))? } else { vec![0.0; (total * super::sound::RATE as f64) as usize * 2] };
    write_wav(&sound, &wav)?;
    drop(sound);

    // About 10 Mbit/s for 1080×1920 at 30: a bit above what Instagram keeps.
    let rate = (plan.width as f64 * plan.height as f64 * plan.fps / 30.0 / (1080.0 * 1920.0) * 10_000.0).clamp(1500.0, 40_000.0) as u32;
    let mut c = engine.command();
    c.args(["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-video_size", &format!("{}x{}", plan.width, plan.height), "-framerate", &plan.fps.to_string(), "-i", "pipe:0"]);
    c.arg("-i").arg(super::input(&wav));
    c.args(["-map", "0:v:0", "-map", "1:a:0", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", writer]).args(options);
    c.args(["-b:v", &format!("{rate}k"), "-maxrate", &format!("{}k", rate * 3 / 2), "-bufsize", &format!("{}k", rate * 2), "-g", &((plan.fps * 2.0) as u32).to_string()]);
    c.args(["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"]);
    c.args(["-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-f", "mp4"]).arg(super::input(&part));
    let mut child = c.stdin(Stdio::piped()).stderr(Stdio::piped()).spawn().map_err(|e| Error::io(&engine.ffmpeg, e))?;
    let mut pipe = child.stdin.take().expect("piped");
    let mut errors = child.stderr.take().expect("piped");
    let note = std::thread::spawn(move || {
        let mut s = String::new();
        let _ = errors.read_to_string(&mut s);
        s
    });
    // Drawing and writing take turns waiting for each other, so they run side by side.
    let (send, take) = std::sync::mpsc::sync_channel::<Vec<u8>>(3);
    let feed = std::thread::spawn(move || {
        for px in take {
            if pipe.write_all(&px).is_err() {
                return false;
            }
        }
        true
    });
    let n = plan.frames.len();
    let drawn = (0..n).try_for_each(|i| {
        progress.step(0.08 + 0.9 * i as f32 / n as f32, &format!("Making the video… {} of {} seconds", (i as f64 / plan.fps) as u32, total.round() as u32))?;
        let px = painter.paint(i)?.to_vec();
        // If FFmpeg stopped early, its own message below says why.
        let _ = send.send(px);
        Ok(())
    });
    drop(send);
    if let Err(e) = drawn {
        let _ = child.kill();
        let _ = feed.join();
        let _ = child.wait();
        return Err(e);
    }
    let fed = feed.join().unwrap_or(false);
    let _ = progress.step(0.98, "Finishing…");
    let status = child.wait().map_err(|e| Error::io(&engine.ffmpeg, e))?;
    let note = note.join().unwrap_or_default();
    if !status.success() || !fed {
        let why = note.lines().rev().find(|l| !l.trim().is_empty()).unwrap_or("no reason given").trim().to_string();
        let full = why.contains("No space left");
        return Err(Error::invalid(if full { "The disk is full. Free some space and try again.".into() } else { format!("The video could not be written ({why}).") }));
    }
    std::fs::rename(&part, out).map_err(|e| Error::io(out, e))
}

struct Clean(Vec<PathBuf>);
impl Drop for Clean {
    fn drop(&mut self) {
        for p in &self.0 {
            let _ = std::fs::remove_file(p);
        }
    }
}
