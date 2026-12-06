//! Everyday photo tools: convert, compress, crop/rotate, print sheet, remove location, rename.

use std::path::{Path, PathBuf};

use image::{DynamicImage, GenericImageView};
use serde::{Deserialize, Serialize};

use super::resize::{apply_crop, encode_to_size, CropRect};
use super::{encode, flatten_alpha, load_oriented, parse_hex_color, resize_exact, resize_fit_within, OutFormat};
use crate::{paths, Error, Progress, Result};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileResult {
    pub input: PathBuf,
    pub output: PathBuf,
    pub before: u64,
    pub after: u64,
    pub note: Option<String>,
}

fn out_dir_for(input: &Path, out_dir: Option<&Path>) -> PathBuf {
    out_dir.map(Path::to_path_buf).unwrap_or_else(|| input.parent().unwrap_or(Path::new(".")).to_path_buf())
}

// ---------------------------------------------------------------- convert

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConvertOptions {
    pub format: OutFormat,
    #[serde(default = "q90")]
    pub quality: u8,
    /// Colour used behind transparent areas when converting to JPEG.
    #[serde(default = "white")]
    pub background: String,
}
fn q90() -> u8 { 90 }
fn white() -> String { "#ffffff".into() }

pub fn convert(inputs: &[PathBuf], opts: &ConvertOptions, out_dir: Option<&Path>, progress: &Progress) -> Result<Vec<FileResult>> {
    let format = if opts.format == OutFormat::Same { OutFormat::Jpeg } else { opts.format };
    let mut out = Vec::new();
    for (i, input) in inputs.iter().enumerate() {
        progress.item(i, inputs.len(), &format!("Converting {}", paths::stem(input)))?;
        let mut img = load_oriented(input)?;
        if format == OutFormat::Jpeg {
            img = flatten_alpha(img, parse_hex_color(&opts.background));
        }
        let bytes = encode(&img, format, opts.quality, None)?;
        let output = paths::unique_output(&out_dir_for(input, out_dir), &paths::stem(input), "", format.ext());
        paths::write_atomic(&output, &bytes)?;
        out.push(FileResult { input: input.clone(), before: paths::file_size(input), after: bytes.len() as u64, output, note: None });
    }
    Ok(out)
}

// ---------------------------------------------------------------- compress

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PhotoCompressOptions {
    /// JPEG quality 1–100.
    #[serde(default = "q75")]
    pub quality: u8,
    /// Also shrink so the longest side is at most this many pixels.
    #[serde(default)]
    pub max_side: Option<u32>,
    /// Or: aim for this file size instead of a quality.
    #[serde(default)]
    pub target_kb: Option<u32>,
}
fn q75() -> u8 { 75 }

pub fn compress(inputs: &[PathBuf], opts: &PhotoCompressOptions, out_dir: Option<&Path>, progress: &Progress) -> Result<Vec<FileResult>> {
    let mut out = Vec::new();
    for (i, input) in inputs.iter().enumerate() {
        progress.item(i, inputs.len(), &format!("Compressing {}", paths::stem(input)))?;
        let before = paths::file_size(input);
        let mut img = load_oriented(input)?;
        if let Some(max) = opts.max_side.filter(|m| *m > 0) {
            img = resize_fit_within(&img, max);
        }
        // Keep transparent PNGs as PNG so they don't get a white box.
        let keep_png = img.color().has_alpha() && OutFormat::Same.resolve(input) == OutFormat::Png;
        let (bytes, ext, note) = if keep_png {
            (super::encode_png(&img, None)?, "png", Some("Kept as PNG because it has transparency".to_string()))
        } else if let Some(kb) = opts.target_kb {
            let e = encode_to_size(&img, Some(kb as u64 * 1024), None, true, None)?;
            (e.bytes, "jpg", e.warning)
        } else {
            (super::encode_jpeg(&img, opts.quality, None)?, "jpg", None)
        };
        let output = paths::unique_output(&out_dir_for(input, out_dir), &paths::stem(input), "compressed", ext);
        paths::write_atomic(&output, &bytes)?;
        out.push(FileResult { input: input.clone(), output, before, after: bytes.len() as u64, note });
    }
    Ok(out)
}

// ---------------------------------------------------------------- crop / rotate / flip

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EditOptions {
    /// Clockwise rotation: 0, 90, 180 or 270 (applied first).
    #[serde(default)]
    pub rotate: i32,
    #[serde(default)]
    pub flip_horizontal: bool,
    #[serde(default)]
    pub flip_vertical: bool,
    /// Crop rectangle in fractions of the rotated/flipped photo.
    #[serde(default)]
    pub crop: Option<CropRect>,
    #[serde(default = "same")]
    pub format: OutFormat,
    #[serde(default = "q92")]
    pub quality: u8,
}
fn same() -> OutFormat { OutFormat::Same }
fn q92() -> u8 { 92 }

pub fn edit_image(img: DynamicImage, opts: &EditOptions) -> DynamicImage {
    let mut img = match opts.rotate.rem_euclid(360) {
        90 => img.rotate90(),
        180 => img.rotate180(),
        270 => img.rotate270(),
        _ => img,
    };
    if opts.flip_horizontal {
        img = img.fliph();
    }
    if opts.flip_vertical {
        img = img.flipv();
    }
    apply_crop(&img, opts.crop)
}

pub fn edit(inputs: &[PathBuf], opts: &EditOptions, out_dir: Option<&Path>, progress: &Progress) -> Result<Vec<FileResult>> {
    let mut out = Vec::new();
    for (i, input) in inputs.iter().enumerate() {
        progress.item(i, inputs.len(), &format!("Editing {}", paths::stem(input)))?;
        let img = edit_image(load_oriented(input)?, opts);
        let format = opts.format.resolve(input);
        let bytes = encode(&img, format, opts.quality, None)?;
        let output = paths::unique_output(&out_dir_for(input, out_dir), &paths::stem(input), "edited", format.ext());
        paths::write_atomic(&output, &bytes)?;
        out.push(FileResult { input: input.clone(), output, before: paths::file_size(input), after: bytes.len() as u64, note: None });
    }
    Ok(out)
}

// ---------------------------------------------------------------- print sheet

#[derive(Debug, Clone, Copy, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub enum Paper {
    /// 4×6 inch photo paper (10×15 cm).
    Photo4x6,
    /// 5×7 inch.
    Photo5x7,
    A4,
    Letter,
}

impl Paper {
    fn mm(self) -> (f32, f32) {
        match self {
            Paper::Photo4x6 => (101.6, 152.4),
            Paper::Photo5x7 => (127.0, 177.8),
            Paper::A4 => (210.0, 297.0),
            Paper::Letter => (215.9, 279.4),
        }
    }
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PrintSheetOptions {
    /// Size of each photo on paper, in millimetres (e.g. 35 × 45 passport).
    pub photo_width_mm: f32,
    pub photo_height_mm: f32,
    pub paper: Paper,
    #[serde(default = "gap")]
    pub gap_mm: f32,
    /// Max number of copies; 0 = as many as fit.
    #[serde(default)]
    pub copies: u32,
    /// Thin grey lines to help cut.
    #[serde(default = "yes")]
    pub cut_lines: bool,
    /// Crop region in the source photo (else centre-crop to the photo shape).
    #[serde(default)]
    pub crop: Option<CropRect>,
}
fn gap() -> f32 { 3.0 }
fn yes() -> bool { true }

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PrintSheetResult {
    pub output: PathBuf,
    pub copies: u32,
    pub columns: u32,
    pub rows: u32,
    /// True if the layout is turned sideways to fit more photos.
    pub landscape: bool,
}

pub fn print_sheet(input: &Path, opts: &PrintSheetOptions, out_dir: Option<&Path>, progress: &Progress) -> Result<PrintSheetResult> {
    const DPI: f32 = 300.0;
    let px = |mm: f32| (mm / 25.4 * DPI).round() as u32;
    progress.step(0.1, "Preparing photo")?;
    let (pw, ph) = (opts.photo_width_mm.max(5.0), opts.photo_height_mm.max(5.0));
    let (paper_w, paper_h) = opts.paper.mm();
    let margin = 4.0;
    let gap = opts.gap_mm.max(0.0);
    let fit = |aw: f32, ah: f32| -> (u32, u32) {
        let cols = ((aw - 2.0 * margin + gap) / (pw + gap)).floor().max(0.0) as u32;
        let rows = ((ah - 2.0 * margin + gap) / (ph + gap)).floor().max(0.0) as u32;
        (cols, rows)
    };
    let (c1, r1) = fit(paper_w, paper_h);
    let (c2, r2) = fit(paper_h, paper_w);
    let landscape = c2 * r2 > c1 * r1;
    let (sheet_w, sheet_h, cols, rows) = if landscape { (paper_h, paper_w, c2, r2) } else { (paper_w, paper_h, c1, r1) };
    if cols == 0 || rows == 0 {
        return Err(Error::invalid("That photo size is bigger than the paper"));
    }
    let max = cols * rows;
    let copies = if opts.copies == 0 { max } else { opts.copies.min(max) };

    let src = super::resize::render(
        &apply_crop(&load_oriented(input)?, opts.crop),
        &super::resize::ResizeOptions {
            width: pw, height: ph, unit: super::resize::Unit::Mm, dpi: DPI as u16,
            fit: super::resize::FitMode::Fill, crop: None, background: "#ffffff".into(),
            format: OutFormat::Jpeg, quality: 95, max_kb: None, min_kb: None, allow_shrink: false,
            no_upscale: false, tag: String::new(),
        },
    )?;
    let tile = flatten_alpha(src, [255, 255, 255]).to_rgb8();
    let mut canvas = image::RgbImage::from_pixel(px(sheet_w), px(sheet_h), image::Rgb([255, 255, 255]));
    // Centre the grid on the paper.
    let grid_w = cols as f32 * pw + (cols - 1) as f32 * gap;
    let grid_h = rows as f32 * ph + (rows - 1) as f32 * gap;
    let ox = (sheet_w - grid_w) / 2.0;
    let oy = (sheet_h - grid_h) / 2.0;
    let mut placed = 0;
    'outer: for r in 0..rows {
        for c in 0..cols {
            if placed >= copies {
                break 'outer;
            }
            progress.item(placed as usize, copies as usize, "Laying out photos")?;
            let x = px(ox + c as f32 * (pw + gap));
            let y = px(oy + r as f32 * (ph + gap));
            image::imageops::overlay(&mut canvas, &tile, x as i64, y as i64);
            if opts.cut_lines {
                let (tw, th) = (tile.width(), tile.height());
                let grey = image::Rgb([190, 190, 190]);
                for i in 0..tw + 2 {
                    for yy in [y.saturating_sub(1), y + th] {
                        if let Some(p) = canvas.get_pixel_mut_checked((x + i).saturating_sub(1), yy) { *p = grey; }
                    }
                }
                for j in 0..th + 2 {
                    for xx in [x.saturating_sub(1), x + tw] {
                        if let Some(p) = canvas.get_pixel_mut_checked(xx, (y + j).saturating_sub(1)) { *p = grey; }
                    }
                }
            }
            placed += 1;
        }
    }
    progress.step(0.9, "Saving sheet")?;
    let bytes = super::encode_jpeg(&DynamicImage::ImageRgb8(canvas), 95, Some(DPI as u16))?;
    let output = paths::unique_output(&out_dir_for(input, out_dir), &paths::stem(input), "print sheet", "jpg");
    paths::write_atomic(&output, &bytes)?;
    Ok(PrintSheetResult { output, copies: placed, columns: cols, rows, landscape })
}

// ---------------------------------------------------------------- remove metadata

/// Remove location, camera and other hidden details. JPEG and PNG are cleaned
/// without re-compressing (no quality loss) whenever possible.
pub fn strip_metadata(inputs: &[PathBuf], out_dir: Option<&Path>, progress: &Progress) -> Result<Vec<FileResult>> {
    let mut out = Vec::new();
    for (i, input) in inputs.iter().enumerate() {
        progress.item(i, inputs.len(), &format!("Cleaning {}", paths::stem(input)))?;
        let bytes = paths::read(input)?;
        let had_location = super::info(input).map(|i| i.has_location).unwrap_or(false);
        let orientation = super::exif_orientation(&bytes);
        let (clean, ext) = if super::jpeg_info(&bytes).is_some() && orientation <= 1 {
            (strip_jpeg(&bytes).ok_or_else(|| Error::Image("damaged JPEG".into()))?, "jpg")
        } else if bytes.starts_with(b"\x89PNG\r\n\x1a\n") {
            (strip_png(&bytes).ok_or_else(|| Error::Image("damaged PNG".into()))?, "png")
        } else {
            // Re-encode (also bakes in rotation so the photo stays upright).
            let img = load_oriented(input)?;
            let fmt = OutFormat::Same.resolve(input);
            (encode(&img, fmt, 95, None)?, fmt.ext())
        };
        let output = paths::unique_output(&out_dir_for(input, out_dir), &paths::stem(input), "clean", ext);
        paths::write_atomic(&output, &clean)?;
        out.push(FileResult {
            input: input.clone(),
            output,
            before: bytes.len() as u64,
            after: clean.len() as u64,
            note: Some(if had_location { "Location removed".into() } else { "No location found; other details removed".into() }),
        });
    }
    Ok(out)
}

/// Drop APP1 (EXIF/XMP), APP12/13 (IPTC/Photoshop) and COM segments; keep everything else.
pub fn strip_jpeg(bytes: &[u8]) -> Option<Vec<u8>> {
    if bytes.len() < 4 || bytes[0..2] != [0xFF, 0xD8] {
        return None;
    }
    let mut out = Vec::with_capacity(bytes.len());
    out.extend_from_slice(&bytes[0..2]);
    let mut i = 2;
    while i + 4 <= bytes.len() {
        if bytes[i] != 0xFF {
            return None;
        }
        let marker = bytes[i + 1];
        if marker == 0xDA {
            // Start of scan: copy the rest verbatim.
            out.extend_from_slice(&bytes[i..]);
            return Some(out);
        }
        if marker == 0xFF || (0xD0..=0xD7).contains(&marker) || marker == 0x01 {
            out.push(bytes[i]);
            i += 1;
            continue;
        }
        let len = u16::from_be_bytes([bytes[i + 2], bytes[i + 3]]) as usize;
        let end = (i + 2 + len).min(bytes.len());
        let drop = matches!(marker, 0xE1 | 0xEC | 0xED | 0xFE);
        if !drop {
            out.extend_from_slice(&bytes[i..end]);
        }
        i = end;
    }
    Some(out)
}

/// Drop text and EXIF chunks from a PNG.
pub fn strip_png(bytes: &[u8]) -> Option<Vec<u8>> {
    let mut out = bytes.get(..8)?.to_vec();
    let mut i = 8;
    while i + 12 <= bytes.len() {
        let len = u32::from_be_bytes(bytes[i..i + 4].try_into().ok()?) as usize;
        let kind = &bytes[i + 4..i + 8];
        let end = i + 12 + len;
        if end > bytes.len() {
            return None;
        }
        if !matches!(kind, b"tEXt" | b"zTXt" | b"iTXt" | b"eXIf" | b"tIME") {
            out.extend_from_slice(&bytes[i..end]);
        }
        i = end;
        if kind == b"IEND" {
            break;
        }
    }
    Some(out)
}

// ---------------------------------------------------------------- batch rename

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RenameOptions {
    /// Pattern with `{name}` (old name), `{n}` (counter), `{date}` (date taken, YYYY-MM-DD).
    pub pattern: String,
    #[serde(default = "one")]
    pub start: u32,
    /// Zero-pad the counter to this many digits.
    #[serde(default = "three")]
    pub digits: u32,
    /// Sort by date taken before numbering.
    #[serde(default)]
    pub sort_by_date: bool,
    /// Rename the files where they are. When false, renamed copies go to `out_dir`.
    #[serde(default)]
    pub in_place: bool,
}
fn one() -> u32 { 1 }
fn three() -> u32 { 3 }

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RenamePlan {
    pub from: PathBuf,
    pub to: PathBuf,
}

fn date_taken(path: &Path) -> Option<String> {
    let t = super::info(path).ok()?.taken?;
    // "2026-10-31 17:00:00" or "2026:10:31 17:00:00"
    let d: String = t.chars().take(10).map(|c| if c == ':' { '-' } else { c }).collect();
    (d.len() == 10).then_some(d)
}

/// Work out new names (also used for the live preview in the app).
pub fn plan_rename(inputs: &[PathBuf], opts: &RenameOptions, out_dir: Option<&Path>) -> Result<Vec<RenamePlan>> {
    if !opts.pattern.contains("{n}") && !opts.pattern.contains("{name}") && inputs.len() > 1 {
        return Err(Error::invalid("Include {n} or {name} in the pattern so every file gets a different name"));
    }
    let mut items: Vec<(PathBuf, Option<String>)> = inputs.iter().map(|p| (p.clone(), date_taken(p))).collect();
    if opts.sort_by_date {
        // Dated photos in the order taken; undated ones after them.
        items.sort_by(|a, b| (a.1.is_none(), &a.1).cmp(&(b.1.is_none(), &b.1)).then(a.0.cmp(&b.0)));
    }
    let mut used = std::collections::HashSet::new();
    let mut plans = Vec::new();
    for (i, (path, date)) in items.into_iter().enumerate() {
        let n = format!("{:0width$}", opts.start as usize + i, width = opts.digits.min(8) as usize);
        let name = opts
            .pattern
            .replace("{name}", &paths::stem(&path))
            .replace("{n}", &n)
            .replace("{date}", date.as_deref().unwrap_or("undated"));
        let name = paths::sanitize_file_name(&name);
        let ext = path.extension().map(|e| e.to_string_lossy().to_ascii_lowercase()).unwrap_or_default();
        let dir = if opts.in_place { path.parent().unwrap_or(Path::new(".")).to_path_buf() } else { out_dir_for(&path, out_dir) };
        let mut to = dir.join(if ext.is_empty() { name.clone() } else { format!("{name}.{ext}") });
        let mut k = 2;
        while (to != path && to.exists()) || !used.insert(to.clone()) {
            to = dir.join(format!("{name} ({k}).{ext}"));
            k += 1;
        }
        plans.push(RenamePlan { from: path, to });
    }
    Ok(plans)
}

pub fn rename(inputs: &[PathBuf], opts: &RenameOptions, out_dir: Option<&Path>, progress: &Progress) -> Result<Vec<RenamePlan>> {
    let plans = plan_rename(inputs, opts, out_dir)?;
    for (i, plan) in plans.iter().enumerate() {
        progress.item(i, plans.len(), "Renaming")?;
        if plan.from == plan.to {
            continue;
        }
        if let Some(dir) = plan.to.parent() {
            std::fs::create_dir_all(dir).map_err(|e| Error::io(dir, e))?;
        }
        if opts.in_place {
            std::fs::rename(&plan.from, &plan.to).map_err(|e| Error::io(&plan.from, e))?;
        } else {
            std::fs::copy(&plan.from, &plan.to).map_err(|e| Error::io(&plan.from, e))?;
        }
    }
    Ok(plans)
}

/// Small preview image (used for thumbnails of formats the webview can't show).
pub fn thumbnail_jpeg(path: &Path, max: u32) -> Result<Vec<u8>> {
    let img = load_oriented(path)?;
    let (w, h) = img.dimensions();
    let small = if w.max(h) > max { resize_exact(&img, scale_dims(w, h, max))? } else { img };
    super::encode_jpeg(&small, 80, None)
}

fn scale_dims(w: u32, h: u32, max: u32) -> (u32, u32) {
    let s = max as f64 / w.max(h) as f64;
    (((w as f64 * s).round() as u32).max(1), ((h as f64 * s).round() as u32).max(1))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::photo::testutil::photo;

    #[test]
    fn sheet_and_strip() {
        let dir = tempfile::tempdir().unwrap();
        let p = dir.path().join("kid.jpg");
        photo(800, 1000).save(&p).unwrap();
        let r = print_sheet(
            &p,
            &PrintSheetOptions { photo_width_mm: 35.0, photo_height_mm: 45.0, paper: Paper::Photo4x6, gap_mm: 3.0, copies: 0, cut_lines: true, crop: None },
            None,
            &Progress::none(),
        )
        .unwrap();
        assert!(r.copies >= 6, "{} copies", r.copies);
        let sheet = image::open(&r.output).unwrap();
        assert!(sheet.width() == 1200 || sheet.width() == 1800);

        let cleaned = strip_metadata(std::slice::from_ref(&p), None, &Progress::none()).unwrap();
        let back = image::open(&cleaned[0].output).unwrap();
        assert_eq!(back.dimensions(), (800, 1000));
    }

    #[test]
    fn convert_compress_edit_rename() {
        let dir = tempfile::tempdir().unwrap();
        let p = dir.path().join("a.png");
        photo(600, 400).save(&p).unwrap();
        let c = convert(std::slice::from_ref(&p), &ConvertOptions { format: OutFormat::Jpeg, quality: 85, background: "#fff".into() }, None, &Progress::none()).unwrap();
        assert!(c[0].output.extension().unwrap() == "jpg");
        let z = compress(&[c[0].output.clone()], &PhotoCompressOptions { quality: 60, max_side: Some(300), target_kb: None }, None, &Progress::none()).unwrap();
        assert_eq!(image::open(&z[0].output).unwrap().dimensions(), (300, 200));
        let e = edit(std::slice::from_ref(&p), &EditOptions { rotate: 90, flip_horizontal: true, flip_vertical: false, crop: None, format: OutFormat::Same, quality: 90 }, None, &Progress::none()).unwrap();
        assert_eq!(image::open(&e[0].output).unwrap().dimensions(), (400, 600));

        let out = dir.path().join("renamed");
        let plans = rename(
            &[p.clone(), c[0].output.clone()],
            &RenameOptions { pattern: "Trip_{n}".into(), start: 1, digits: 3, sort_by_date: false, in_place: false },
            Some(&out),
            &Progress::none(),
        )
        .unwrap();
        assert!(plans.iter().any(|p| p.to.file_name().unwrap() == "Trip_001.png"));
        assert!(p.exists(), "copy mode keeps originals");
    }
}
