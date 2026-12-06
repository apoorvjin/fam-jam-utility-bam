//! Make PDFs smaller: tidy structure, then re-encode large embedded photos.

use std::path::Path;

use image::{DynamicImage, GenericImageView};
use lopdf::{Document, Object, ObjectId};
use serde::{Deserialize, Serialize};

use super::{open_bytes, to_bytes};
use crate::{paths, photo, Progress, Result};

#[derive(Debug, Clone, Copy, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub enum CompressLevel {
    /// Lossless clean-up only. Text and pictures look identical.
    Light,
    /// Pictures at ~150 dpi. Great for email and uploads.
    Balanced,
    /// Pictures at ~96 dpi, stronger JPEG. Smallest file, still readable on screen.
    Strong,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CompressOptions {
    pub level: CompressLevel,
    #[serde(default)]
    pub grayscale: bool,
    /// Try to get the file under this many kilobytes (overrides `level`).
    #[serde(default)]
    pub target_kb: Option<u64>,
    #[serde(default)]
    pub password: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CompressResult {
    pub before: u64,
    pub after: u64,
    /// `false` when a target size was requested but could not be reached.
    pub reached_target: bool,
    /// `true` when the original was already as small as we could make it (we then copy it).
    pub kept_original: bool,
}

/// (longest side in pixels, JPEG quality). A4 long side is 11.7 in.
fn settings(level: CompressLevel) -> Option<(u32, u8)> {
    match level {
        CompressLevel::Light => None,
        CompressLevel::Balanced => Some((1754, 70)),
        CompressLevel::Strong => Some((1123, 50)),
    }
}

const TARGET_LADDER: [(u32, u8); 7] = [(2200, 80), (1754, 70), (1400, 60), (1123, 50), (900, 42), (700, 35), (500, 30)];

pub fn compress(input: &Path, output: &Path, opts: &CompressOptions, progress: &Progress) -> Result<CompressResult> {
    let original = paths::read(input)?;
    let before = original.len() as u64;
    progress.step(0.05, "Reading PDF")?;
    let base = open_bytes(&original, opts.password.as_deref())?;
    let was_protected = opts.password.as_deref().is_some_and(|p| !p.is_empty());

    let attempt = |setting: Option<(u32, u8)>, progress: &Progress| -> Result<Vec<u8>> {
        let mut doc = base.clone();
        tidy(&mut doc);
        if let Some((max_px, q)) = setting {
            recompress_images(&mut doc, max_px, q, opts.grayscale, progress)?;
        } else if opts.grayscale {
            recompress_images(&mut doc, u32::MAX, 85, true, progress)?;
        }
        to_bytes(&mut doc)
    };

    let mut reached_target = true;
    let bytes = if let Some(target_kb) = opts.target_kb {
        let target = target_kb * 1024;
        let mut best = attempt(None, progress)?;
        if best.len() as u64 > target {
            reached_target = false;
            for (i, &step) in TARGET_LADDER.iter().enumerate() {
                progress.step(0.1 + 0.85 * i as f32 / TARGET_LADDER.len() as f32, "Trying a smaller size")?;
                let b = attempt(Some(step), &Progress::none())?;
                if b.len() < best.len() {
                    best = b;
                }
                if best.len() as u64 <= target {
                    reached_target = true;
                    break;
                }
            }
        }
        best
    } else {
        attempt(settings(opts.level), progress)?
    };

    progress.step(0.97, "Saving")?;
    // Never hand back something bigger than what we were given (unless we removed a password).
    let kept_original = bytes.len() as u64 >= before && !was_protected;
    let final_bytes = if kept_original { &original } else { &bytes };
    paths::write_atomic(output, final_bytes)?;
    Ok(CompressResult {
        before,
        after: final_bytes.len() as u64,
        reached_target: reached_target && opts.target_kb.is_none_or(|t| final_bytes.len() as u64 <= t * 1024),
        kept_original,
    })
}

/// Lossless clean-up: drop page thumbnails and private app data, unused objects, compress streams.
fn tidy(doc: &mut Document) {
    let page_ids: Vec<ObjectId> = doc.get_pages().into_values().collect();
    for id in page_ids {
        if let Ok(page) = doc.get_dictionary_mut(id) {
            page.remove(b"Thumb");
            page.remove(b"PieceInfo");
        }
    }
    if let Ok(cat) = doc.catalog_mut() {
        cat.remove(b"PieceInfo");
    }
    doc.prune_objects();
    doc.delete_zero_length_streams();
    doc.compress();
}

fn color_components(doc: &Document, cs: &Object) -> Option<u8> {
    let cs = doc.dereference(cs).ok()?.1;
    match cs {
        Object::Name(n) => match n.as_slice() {
            b"DeviceRGB" | b"CalRGB" => Some(3),
            b"DeviceGray" | b"CalGray" => Some(1),
            _ => None,
        },
        Object::Array(arr) => {
            let kind = arr.first()?.as_name().ok()?;
            match kind {
                b"ICCBased" => {
                    let stream = doc.dereference(arr.get(1)?).ok()?.1.as_stream().ok()?;
                    match stream.dict.get(b"N").ok()?.as_i64().ok()? {
                        1 => Some(1),
                        3 => Some(3),
                        _ => None,
                    }
                }
                b"CalRGB" => Some(3),
                b"CalGray" => Some(1),
                _ => None,
            }
        }
        _ => None,
    }
}

fn recompress_images(doc: &mut Document, max_px: u32, quality: u8, grayscale: bool, progress: &Progress) -> Result<()> {
    let ids: Vec<ObjectId> = doc
        .objects
        .iter()
        .filter(|(_, o)| {
            o.as_stream().is_ok_and(|s| s.dict.get(b"Subtype").and_then(|t| t.as_name()).is_ok_and(|n| n == b"Image"))
        })
        .map(|(id, _)| *id)
        .collect();
    let total = ids.len();
    for (i, id) in ids.into_iter().enumerate() {
        progress.item(i, total.max(1), &format!("Shrinking picture {} of {}", i + 1, total))?;
        let Some(new) = recompress_one(doc, id, max_px, quality, grayscale) else { continue };
        if let Ok(Object::Stream(stream)) = doc.get_object_mut(id) {
            let (data, w, h, gray) = new;
            stream.dict.set("Width", w as i64);
            stream.dict.set("Height", h as i64);
            stream.dict.set("BitsPerComponent", 8);
            stream.dict.set("Filter", "DCTDecode");
            stream.dict.remove(b"DecodeParms");
            if gray {
                stream.dict.set("ColorSpace", "DeviceGray");
            } else if !matches!(stream.dict.get(b"ColorSpace"), Ok(Object::Array(_))) {
                stream.dict.set("ColorSpace", "DeviceRGB");
            }
            stream.set_content(data);
            stream.allows_compression = false;
        }
    }
    Ok(())
}

/// Returns (jpeg bytes, width, height, is_gray) when re-encoding is worthwhile.
fn recompress_one(doc: &Document, id: ObjectId, max_px: u32, quality: u8, grayscale: bool) -> Option<(Vec<u8>, u32, u32, bool)> {
    let stream = doc.get_object(id).ok()?.as_stream().ok()?;
    let dict = &stream.dict;
    if dict.get(b"ImageMask").and_then(|o| o.as_bool()).unwrap_or(false) || dict.has(b"Decode") || dict.has(b"Mask") {
        return None;
    }
    if dict.get(b"BitsPerComponent").and_then(|o| o.as_i64()).unwrap_or(8) != 8 {
        return None;
    }
    let w = dict.get(b"Width").and_then(|o| o.as_i64()).ok()? as u32;
    let h = dict.get(b"Height").and_then(|o| o.as_i64()).ok()? as u32;
    if w < 16 || h < 16 {
        return None;
    }
    let n = color_components(doc, dict.get(b"ColorSpace").ok()?)?;
    let filters: Vec<Vec<u8>> = stream.filters().map(|f| f.into_iter().map(|x| x.to_vec()).collect()).unwrap_or_default();
    let old_len = stream.content.len();

    let img: DynamicImage = match filters.iter().map(|f| f.as_slice()).collect::<Vec<_>>().as_slice() {
        [b"DCTDecode"] => {
            let decoded = image::load_from_memory_with_format(&stream.content, image::ImageFormat::Jpeg).ok()?;
            let expected = if n == 1 { 1 } else { 3 };
            if decoded.color().channel_count() != expected {
                return None;
            }
            decoded
        }
        [] | [b"FlateDecode"] => {
            let raw = if filters.is_empty() { stream.content.clone() } else { stream.decompressed_content_with_limit(400 << 20).ok()? };
            if raw.len() < (w as usize) * (h as usize) * n as usize {
                return None;
            }
            let raw = raw[..(w as usize) * (h as usize) * n as usize].to_vec();
            if n == 1 {
                DynamicImage::ImageLuma8(image::GrayImage::from_raw(w, h, raw)?)
            } else {
                DynamicImage::ImageRgb8(image::RgbImage::from_raw(w, h, raw)?)
            }
        }
        _ => return None,
    };
    let already_jpeg = filters.len() == 1 && filters[0] == b"DCTDecode";
    let needs_resize = w.max(h) > max_px;
    let needs_gray = grayscale && n == 3;
    if already_jpeg && !needs_resize && !needs_gray && quality >= 80 {
        return None;
    }
    let mut img = if needs_resize { photo::resize_exact(&img, scaled(w, h, max_px)).ok()? } else { img };
    if needs_gray || n == 1 {
        img = DynamicImage::ImageLuma8(img.to_luma8());
    }
    let (nw, nh) = img.dimensions();
    let data = photo::encode_jpeg(&img, quality, None).ok()?;
    if (data.len() as f64) < old_len as f64 * 0.9 {
        Some((data, nw, nh, needs_gray || n == 1))
    } else {
        None
    }
}

fn scaled(w: u32, h: u32, max_px: u32) -> (u32, u32) {
    let s = max_px as f64 / w.max(h) as f64;
    (((w as f64 * s).round() as u32).max(1), ((h as f64 * s).round() as u32).max(1))
}


#[cfg(test)]
mod tests {
    use super::*;
    use crate::pdf::from_images::{images_to_pdf, ImagesToPdfOptions, Orientation, PageSize};
    use crate::photo::testutil::photo;

    #[test]
    fn photos_to_pdf_then_compress() {
        let dir = tempfile::tempdir().unwrap();
        let jpg = dir.path().join("a.jpg");
        let png = dir.path().join("b.png");
        // Large, high-quality JPEG (like a phone photo) and a PNG.
        std::fs::write(&jpg, crate::photo::encode_jpeg(&photo(3000, 2000), 95, None).unwrap()).unwrap();
        photo(1200, 1600).save(&png).unwrap();
        let pdf = dir.path().join("photos.pdf");
        images_to_pdf(
            &[jpg, png],
            &ImagesToPdfOptions { page_size: PageSize::A4, orientation: Orientation::Auto, margin_mm: 10.0, jpeg_quality: None },
            &pdf,
            &Progress::none(),
        )
        .unwrap();
        let doc = lopdf::Document::load(&pdf).unwrap();
        assert_eq!(doc.get_pages().len(), 2);
        // First page landscape because the photo is landscape.
        let b = crate::pdf::page_box(&doc, doc.get_pages()[&1]).unwrap();
        assert!(b[2] > b[3]);

        let out = dir.path().join("small.pdf");
        let r = compress(&pdf, &out, &CompressOptions { level: CompressLevel::Strong, grayscale: false, target_kb: None, password: None }, &Progress::none()).unwrap();
        assert!(r.after < r.before / 2, "{} -> {}", r.before, r.after);
        assert_eq!(lopdf::Document::load(&out).unwrap().get_pages().len(), 2);

        let out2 = dir.path().join("target.pdf");
        let r = compress(&pdf, &out2, &CompressOptions { level: CompressLevel::Light, grayscale: true, target_kb: Some(150), password: None }, &Progress::none()).unwrap();
        assert!(r.reached_target && r.after <= 150 * 1024, "{r:?}");
    }
}
