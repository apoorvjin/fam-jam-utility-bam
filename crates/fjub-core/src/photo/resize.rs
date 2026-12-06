//! The star photo tool: resize to any size (px / mm / cm / inches) and/or
//! squeeze under a file-size limit ("photo must be under 50 KB").

use std::path::{Path, PathBuf};

use image::{DynamicImage, GenericImageView};
use serde::{Deserialize, Serialize};

use super::{encode, encode_jpeg, flatten_alpha, load_oriented, parse_hex_color, resize_exact, OutFormat};
use crate::{paths, Error, Progress, Result};

#[derive(Debug, Clone, Copy, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub enum Unit {
    Px,
    Mm,
    Cm,
    In,
}

#[derive(Debug, Clone, Copy, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub enum FitMode {
    /// Fill the whole size, trimming edges that do not fit (no bars).
    Fill,
    /// Show the whole photo, adding coloured bars to reach the exact size.
    Fit,
    /// Squash/stretch to the exact size (may distort).
    Stretch,
    /// Shrink to fit inside the size, keeping shape; output may be smaller on one side.
    Within,
}

/// Crop rectangle as fractions (0–1) of the upright photo, chosen in the UI.
#[derive(Debug, Clone, Copy, Deserialize, Serialize, PartialEq)]
pub struct CropRect {
    pub x: f32,
    pub y: f32,
    pub w: f32,
    pub h: f32,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ResizeOptions {
    /// Target width; 0 = work it out from height and the photo's shape.
    #[serde(default)]
    pub width: f32,
    /// Target height; 0 = work it out from width and the photo's shape.
    #[serde(default)]
    pub height: f32,
    pub unit: Unit,
    /// Dots per inch, used to turn mm/cm/in into pixels and stored in the file for printing.
    #[serde(default = "default_dpi")]
    pub dpi: u16,
    pub fit: FitMode,
    /// Region of the photo to use (same for every photo in a batch). `None` = centre.
    #[serde(default)]
    pub crop: Option<CropRect>,
    /// Bar / transparency colour.
    #[serde(default = "white")]
    pub background: String,
    pub format: OutFormat,
    #[serde(default = "default_quality")]
    pub quality: u8,
    /// Keep the file at or under this many KB (forces JPEG).
    #[serde(default)]
    pub max_kb: Option<u32>,
    /// Keep the file at or above this many KB (some forms require a minimum).
    #[serde(default)]
    pub min_kb: Option<u32>,
    /// When the KB limit can't be met at the requested size, allow shrinking the pixels too.
    #[serde(default = "yes")]
    pub allow_shrink: bool,
    /// Do not enlarge small photos (only used when one side is 0 / Within mode).
    #[serde(default)]
    pub no_upscale: bool,
    /// Name tag appended to output files, e.g. "passport". Empty = "<w>x<h>".
    #[serde(default)]
    pub tag: String,
}

fn default_dpi() -> u16 { 300 }
fn white() -> String { "#ffffff".into() }
fn default_quality() -> u8 { 90 }
fn yes() -> bool { true }

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ResizeResult {
    pub input: PathBuf,
    pub output: PathBuf,
    pub width: u32,
    pub height: u32,
    pub size_bytes: u64,
    pub quality: Option<u8>,
    /// Set when a size limit could not be met exactly.
    pub warning: Option<String>,
}

pub fn to_pixels(value: f32, unit: Unit, dpi: u16) -> u32 {
    let px = match unit {
        Unit::Px => value,
        Unit::Mm => value / 25.4 * dpi as f32,
        Unit::Cm => value / 2.54 * dpi as f32,
        Unit::In => value * dpi as f32,
    };
    px.round().max(0.0) as u32
}

/// Apply a fractional crop rectangle.
pub fn apply_crop(img: &DynamicImage, crop: Option<CropRect>) -> DynamicImage {
    let Some(c) = crop else { return img.clone() };
    let (w, h) = img.dimensions();
    let x = (c.x.clamp(0.0, 1.0) * w as f32).round() as u32;
    let y = (c.y.clamp(0.0, 1.0) * h as f32).round() as u32;
    let cw = ((c.w.clamp(0.0, 1.0) * w as f32).round() as u32).clamp(1, w - x.min(w - 1));
    let ch = ((c.h.clamp(0.0, 1.0) * h as f32).round() as u32).clamp(1, h - y.min(h - 1));
    img.crop_imm(x.min(w - 1), y.min(h - 1), cw, ch)
}

/// Produce the resized picture (pixels only, no encoding).
pub fn render(img: &DynamicImage, opts: &ResizeOptions) -> Result<DynamicImage> {
    let img = apply_crop(img, opts.crop);
    let (sw, sh) = img.dimensions();
    let mut tw = to_pixels(opts.width, opts.unit, opts.dpi);
    let mut th = to_pixels(opts.height, opts.unit, opts.dpi);
    if tw == 0 && th == 0 {
        return Err(Error::invalid("Enter a width or a height"));
    }
    if tw > 20000 || th > 20000 {
        return Err(Error::invalid("That size is too large (max 20,000 pixels per side)"));
    }
    // One side missing → keep the photo's shape.
    if tw == 0 {
        tw = ((th as f64) * sw as f64 / sh as f64).round().max(1.0) as u32;
    } else if th == 0 {
        th = ((tw as f64) * sh as f64 / sw as f64).round().max(1.0) as u32;
    }
    if opts.no_upscale && (tw > sw || th > sh) && matches!(opts.fit, FitMode::Within) {
        return Ok(img);
    }
    let bg = parse_hex_color(&opts.background);
    Ok(match opts.fit {
        FitMode::Stretch => resize_exact(&img, (tw, th))?,
        FitMode::Within => {
            let s = (tw as f64 / sw as f64).min(th as f64 / sh as f64);
            resize_exact(&img, (((sw as f64 * s).round() as u32).max(1), ((sh as f64 * s).round() as u32).max(1)))?
        }
        FitMode::Fill => {
            // Crop the centre (of the user's crop) to the target shape, then resize.
            let target_ratio = tw as f64 / th as f64;
            let src_ratio = sw as f64 / sh as f64;
            let (cw, ch) = if src_ratio > target_ratio {
                (((sh as f64) * target_ratio).round() as u32, sh)
            } else {
                (sw, ((sw as f64) / target_ratio).round() as u32)
            };
            let (cw, ch) = (cw.clamp(1, sw), ch.clamp(1, sh));
            let cropped = img.crop_imm((sw - cw) / 2, (sh - ch) / 2, cw, ch);
            resize_exact(&cropped, (tw, th))?
        }
        FitMode::Fit => {
            let s = (tw as f64 / sw as f64).min(th as f64 / sh as f64);
            let (nw, nh) = (((sw as f64 * s).round() as u32).clamp(1, tw), ((sh as f64 * s).round() as u32).clamp(1, th));
            let inner = flatten_alpha(resize_exact(&img, (nw, nh))?, bg);
            let mut canvas = image::RgbImage::from_pixel(tw, th, image::Rgb(bg));
            image::imageops::overlay(&mut canvas, &inner.to_rgb8(), ((tw - nw) / 2) as i64, ((th - nh) / 2) as i64);
            DynamicImage::ImageRgb8(canvas)
        }
    })
}

pub struct Encoded {
    pub bytes: Vec<u8>,
    pub quality: u8,
    pub width: u32,
    pub height: u32,
    pub warning: Option<String>,
}

/// Find the best JPEG quality that lands between `min_bytes` and `max_bytes`,
/// shrinking the picture if allowed and needed.
pub fn encode_to_size(
    img: &DynamicImage,
    max_bytes: Option<u64>,
    min_bytes: Option<u64>,
    allow_shrink: bool,
    dpi: Option<u16>,
) -> Result<Encoded> {
    let mut img = img.clone();
    for _round in 0..25 {
        let (w, h) = img.dimensions();
        // Binary-search the highest quality that fits under max.
        let (mut lo, mut hi) = (5u8, 95u8);
        let mut best: Option<(u8, Vec<u8>)> = None;
        if let Some(max) = max_bytes {
            while lo <= hi {
                let q = (lo + hi) / 2;
                let bytes = encode_jpeg(&img, q, dpi)?;
                if bytes.len() as u64 <= max {
                    best = Some((q, bytes));
                    lo = q + 1;
                } else {
                    if q == 0 { break; }
                    hi = q - 1;
                }
            }
        } else {
            best = Some((95, encode_jpeg(&img, 95, dpi)?));
        }
        match best {
            Some((q, bytes)) => {
                let mut warning = None;
                if let Some(min) = min_bytes {
                    if (bytes.len() as u64) < min {
                        warning = Some(format!(
                            "The photo is {} KB even at the highest quality — smaller than the {} KB minimum. Try a larger size.",
                            bytes.len() / 1024,
                            min / 1024
                        ));
                    }
                }
                if _round > 0 {
                    warning.get_or_insert_with(|| format!("Pixels reduced to {w}×{h} to fit the size limit"));
                }
                return Ok(Encoded { bytes, quality: q, width: w, height: h, warning });
            }
            None if allow_shrink && w > 16 && h > 16 => {
                img = resize_exact(&img, (((w as f64) * 0.88).round() as u32, ((h as f64) * 0.88).round() as u32))?;
            }
            None => {
                return Err(Error::invalid(format!(
                    "This photo can't get under {} KB at {w}×{h}. Allow shrinking or pick a bigger limit.",
                    max_bytes.unwrap_or(0) / 1024
                )))
            }
        }
    }
    Err(Error::invalid("Could not reach the size limit"))
}

/// Encode with quality, then optionally enforce limits.
pub fn encode_with_limits(img: &DynamicImage, opts: &ResizeOptions, format: OutFormat) -> Result<Encoded> {
    let dpi = Some(opts.dpi);
    if opts.max_kb.is_some() || opts.min_kb.is_some() {
        let max = opts.max_kb.map(|k| k as u64 * 1024);
        let min = opts.min_kb.map(|k| k as u64 * 1024);
        // Respect the chosen quality when it already satisfies the limits.
        let first = encode_jpeg(img, opts.quality, dpi)?;
        let fits_max = max.is_none_or(|m| first.len() as u64 <= m);
        let fits_min = min.is_none_or(|m| first.len() as u64 >= m);
        if fits_max && fits_min {
            let (w, h) = img.dimensions();
            return Ok(Encoded { bytes: first, quality: opts.quality, width: w, height: h, warning: None });
        }
        if fits_max && !fits_min {
            // Too small: walk quality upwards.
            for q in (opts.quality..=100).step_by(2) {
                let b = encode_jpeg(img, q, dpi)?;
                if b.len() as u64 >= min.unwrap_or(0) && max.is_none_or(|m| b.len() as u64 <= m) {
                    let (w, h) = img.dimensions();
                    return Ok(Encoded { bytes: b, quality: q, width: w, height: h, warning: None });
                }
            }
        }
        return encode_to_size(img, max, min, opts.allow_shrink, dpi);
    }
    let (w, h) = img.dimensions();
    let q = opts.quality;
    Ok(Encoded { bytes: encode(img, format, q, dpi)?, quality: q, width: w, height: h, warning: None })
}

pub fn resize_files(inputs: &[PathBuf], opts: &ResizeOptions, out_dir: Option<&Path>, progress: &Progress) -> Result<Vec<ResizeResult>> {
    if inputs.is_empty() {
        return Err(Error::invalid("Add at least one photo"));
    }
    let mut results = Vec::with_capacity(inputs.len());
    for (i, input) in inputs.iter().enumerate() {
        progress.item(i, inputs.len(), &format!("Resizing {}", paths::stem(input)))?;
        let img = load_oriented(input)?;
        let resized = render(&img, opts)?;
        let format = if opts.max_kb.is_some() || opts.min_kb.is_some() { OutFormat::Jpeg } else { opts.format.resolve(input) };
        let enc = encode_with_limits(&resized, opts, format)?;
        let dir = out_dir.map(Path::to_path_buf).unwrap_or_else(|| input.parent().unwrap_or(Path::new(".")).to_path_buf());
        let tag = if opts.tag.trim().is_empty() { format!("{}x{}", enc.width, enc.height) } else { paths::sanitize_file_name(&opts.tag) };
        let output = paths::unique_output(&dir, &paths::stem(input), &tag, format.ext());
        paths::write_atomic(&output, &enc.bytes)?;
        results.push(ResizeResult {
            input: input.clone(),
            output,
            width: enc.width,
            height: enc.height,
            size_bytes: enc.bytes.len() as u64,
            quality: matches!(format, OutFormat::Jpeg).then_some(enc.quality),
            warning: enc.warning,
        });
    }
    progress.step(1.0, "Done")?;
    Ok(results)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::photo::testutil::photo;

    fn opts(w: f32, h: f32, unit: Unit, fit: FitMode) -> ResizeOptions {
        ResizeOptions {
            width: w, height: h, unit, dpi: 300, fit, crop: None, background: "#ffffff".into(),
            format: OutFormat::Jpeg, quality: 90, max_kb: None, min_kb: None, allow_shrink: true,
            no_upscale: false, tag: String::new(),
        }
    }

    #[test]
    fn units() {
        assert_eq!(to_pixels(35.0, Unit::Mm, 300), 413);
        assert_eq!(to_pixels(45.0, Unit::Mm, 300), 531);
        assert_eq!(to_pixels(2.0, Unit::In, 300), 600);
        assert_eq!(to_pixels(3.5, Unit::Cm, 300), 413);
    }

    #[test]
    fn fit_modes() {
        let img = photo(800, 600);
        assert_eq!(render(&img, &opts(35.0, 45.0, Unit::Mm, FitMode::Fill)).unwrap().dimensions(), (413, 531));
        assert_eq!(render(&img, &opts(200.0, 200.0, Unit::Px, FitMode::Fit)).unwrap().dimensions(), (200, 200));
        assert_eq!(render(&img, &opts(200.0, 200.0, Unit::Px, FitMode::Within)).unwrap().dimensions(), (200, 150));
        assert_eq!(render(&img, &opts(400.0, 0.0, Unit::Px, FitMode::Fill)).unwrap().dimensions(), (400, 300));
        let mut o = opts(100.0, 100.0, Unit::Px, FitMode::Stretch);
        o.crop = Some(CropRect { x: 0.5, y: 0.5, w: 0.5, h: 0.5 });
        assert_eq!(render(&img, &o).unwrap().dimensions(), (100, 100));
    }

    #[test]
    fn target_size() {
        let img = photo(1600, 1200);
        let enc = encode_to_size(&img, Some(50 * 1024), None, true, Some(300)).unwrap();
        assert!(enc.bytes.len() <= 50 * 1024);
        // Tiny limit forces shrinking.
        let enc = encode_to_size(&img, Some(8 * 1024), None, true, None).unwrap();
        assert!(enc.bytes.len() <= 8 * 1024);
        assert!(enc.width < 1600 && enc.warning.is_some());
        assert!(encode_to_size(&img, Some(1024), None, false, None).is_err());
    }

    #[test]
    fn batch_files() {
        let dir = tempfile::tempdir().unwrap();
        let p = dir.path().join("me.png");
        photo(900, 1200).save(&p).unwrap();
        let mut o = opts(200.0, 230.0, Unit::Px, FitMode::Fill);
        o.max_kb = Some(20);
        o.tag = "exam".into();
        let r = resize_files(&[p], &o, None, &Progress::none()).unwrap();
        assert_eq!(r[0].output.file_name().unwrap(), "me (exam).jpg");
        assert_eq!((r[0].width, r[0].height), (200, 230));
        assert!(r[0].size_bytes <= 20 * 1024);
    }
}
