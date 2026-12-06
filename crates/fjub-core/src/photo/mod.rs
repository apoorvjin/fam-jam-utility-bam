//! Photo tools: resize to any size, shrink to a file size, convert, crop, print sheets…

pub mod resize;
pub mod tools;

use std::io::Cursor;
use std::path::Path;

use fast_image_resize as fr;
use image::{DynamicImage, GenericImageView, ImageDecoder, ImageFormat, ImageReader};
use serde::{Deserialize, Serialize};

use crate::{paths, Error, Result};

/// Output format for photo tools.
#[derive(Debug, Clone, Copy, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum OutFormat {
    /// Keep the input's format (JPEG stays JPEG, PNG stays PNG…).
    Same,
    Jpeg,
    Png,
    Webp,
}

impl OutFormat {
    pub fn ext(self) -> &'static str {
        match self {
            OutFormat::Jpeg | OutFormat::Same => "jpg",
            OutFormat::Png => "png",
            OutFormat::Webp => "webp",
        }
    }

    /// Resolve `Same` against the input file's format.
    pub fn resolve(self, input: &Path) -> OutFormat {
        if self != OutFormat::Same {
            return self;
        }
        match input.extension().map(|e| e.to_string_lossy().to_ascii_lowercase()).as_deref() {
            Some("png") | Some("gif") | Some("bmp") | Some("tif") | Some("tiff") => OutFormat::Png,
            Some("webp") => OutFormat::Webp,
            _ => OutFormat::Jpeg,
        }
    }
}

pub fn is_heic(path: &Path) -> bool {
    matches!(
        path.extension().map(|e| e.to_string_lossy().to_ascii_lowercase()).as_deref(),
        Some("heic") | Some("heif")
    )
}

/// Open a photo and turn it upright according to its EXIF orientation.
pub fn load_oriented(path: &Path) -> Result<DynamicImage> {
    if is_heic(path) {
        return Err(Error::Image(
            "iPhone HEIC photos are converted automatically when added in the app; please add it again".into(),
        ));
    }
    let bytes = paths::read(path)?;
    load_oriented_bytes(&bytes)
}

pub fn load_oriented_bytes(bytes: &[u8]) -> Result<DynamicImage> {
    let reader = ImageReader::new(Cursor::new(bytes)).with_guessed_format().map_err(|e| Error::Image(e.to_string()))?;
    let mut decoder = reader.into_decoder()?;
    let orientation = decoder.orientation().unwrap_or(image::metadata::Orientation::NoTransforms);
    let mut img = DynamicImage::from_decoder(decoder)?;
    img.apply_orientation(orientation);
    Ok(normalize(img))
}

/// Convert unusual pixel formats (16-bit, float) to 8-bit ones every tool understands.
fn normalize(img: DynamicImage) -> DynamicImage {
    match img {
        DynamicImage::ImageLuma8(_) | DynamicImage::ImageLumaA8(_) | DynamicImage::ImageRgb8(_) | DynamicImage::ImageRgba8(_) => img,
        DynamicImage::ImageLuma16(_) => DynamicImage::ImageLuma8(img.to_luma8()),
        other if other.color().has_alpha() => DynamicImage::ImageRgba8(other.to_rgba8()),
        other => DynamicImage::ImageRgb8(other.to_rgb8()),
    }
}

/// EXIF orientation tag (1 = upright). 0 when absent.
pub fn exif_orientation(bytes: &[u8]) -> u32 {
    exif::Reader::new()
        .read_from_container(&mut Cursor::new(bytes))
        .ok()
        .and_then(|e| e.get_field(exif::Tag::Orientation, exif::In::PRIMARY).and_then(|f| f.value.get_uint(0)))
        .unwrap_or(0)
}

pub struct JpegInfo {
    pub width: u32,
    pub height: u32,
    pub components: u8,
}

/// Read size and colour components from a JPEG header without decoding it.
pub fn jpeg_info(bytes: &[u8]) -> Option<JpegInfo> {
    if bytes.len() < 4 || bytes[0] != 0xFF || bytes[1] != 0xD8 {
        return None;
    }
    let mut i = 2;
    while i + 9 < bytes.len() {
        if bytes[i] != 0xFF {
            return None;
        }
        let marker = bytes[i + 1];
        if marker == 0xFF {
            i += 1;
            continue;
        }
        let len = u16::from_be_bytes([bytes[i + 2], bytes[i + 3]]) as usize;
        // SOF0..SOF15 except DHT (C4), JPG (C8), DAC (CC)
        if (0xC0..=0xCF).contains(&marker) && !matches!(marker, 0xC4 | 0xC8 | 0xCC) {
            let height = u16::from_be_bytes([bytes[i + 5], bytes[i + 6]]) as u32;
            let width = u16::from_be_bytes([bytes[i + 7], bytes[i + 8]]) as u32;
            let components = bytes[i + 9];
            return Some(JpegInfo { width, height, components });
        }
        i += 2 + len;
    }
    None
}

/// Put transparent areas on a solid background. Grey photos stay grey.
pub fn flatten_alpha(img: DynamicImage, bg: [u8; 3]) -> DynamicImage {
    if !img.color().has_alpha() {
        return img;
    }
    let gray = matches!(img, DynamicImage::ImageLumaA8(_));
    let rgba = img.to_rgba8();
    let mut out = image::RgbImage::new(rgba.width(), rgba.height());
    for (o, p) in out.pixels_mut().zip(rgba.pixels()) {
        let a = p.0[3] as u32;
        for (c, &b) in bg.iter().enumerate() {
            o.0[c] = ((p.0[c] as u32 * a + b as u32 * (255 - a) + 127) / 255) as u8;
        }
    }
    let out = DynamicImage::ImageRgb8(out);
    if gray { DynamicImage::ImageLuma8(out.to_luma8()) } else { out }
}

pub fn parse_hex_color(hex: &str) -> [u8; 3] {
    let h = hex.trim().trim_start_matches('#');
    if h.len() == 6 {
        if let Ok(v) = u32::from_str_radix(h, 16) {
            return [(v >> 16) as u8, (v >> 8) as u8, v as u8];
        }
    }
    [255, 255, 255]
}

/// High-quality (Lanczos3) resize to an exact size.
pub fn resize_exact(img: &DynamicImage, (w, h): (u32, u32)) -> Result<DynamicImage> {
    let (w, h) = (w.max(1), h.max(1));
    if img.dimensions() == (w, h) {
        return Ok(img.clone());
    }
    let src = normalize(img.clone());
    let mut dst = DynamicImage::new(w, h, src.color());
    let mut resizer = fr::Resizer::new();
    resizer
        .resize(&src, &mut dst, &fr::ResizeOptions::new().resize_alg(fr::ResizeAlg::Convolution(fr::FilterType::Lanczos3)))
        .map_err(|e| Error::Image(e.to_string()))?;
    Ok(dst)
}

/// Shrink so the longest side is at most `max` pixels (never enlarges).
pub fn resize_fit_within(img: &DynamicImage, max: u32) -> DynamicImage {
    let (w, h) = img.dimensions();
    if w.max(h) <= max {
        return img.clone();
    }
    let s = max as f64 / w.max(h) as f64;
    let size = (((w as f64 * s).round() as u32).max(1), ((h as f64 * s).round() as u32).max(1));
    resize_exact(img, size).unwrap_or_else(|_| img.thumbnail(max, max))
}

pub fn encode_jpeg(img: &DynamicImage, quality: u8, dpi: Option<u16>) -> Result<Vec<u8>> {
    let img = flatten_alpha(img.clone(), [255, 255, 255]);
    let mut out = Vec::new();
    let mut enc = image::codecs::jpeg::JpegEncoder::new_with_quality(&mut out, quality.clamp(1, 100));
    if let Some(dpi) = dpi {
        enc.set_pixel_density(image::codecs::jpeg::PixelDensity::dpi(dpi));
    }
    match &img {
        DynamicImage::ImageLuma8(g) => enc.encode_image(g)?,
        other => enc.encode_image(&other.to_rgb8())?,
    }
    Ok(out)
}

pub fn encode_png(img: &DynamicImage, dpi: Option<u16>) -> Result<Vec<u8>> {
    let mut out = Vec::new();
    {
        let (w, h) = img.dimensions();
        let mut enc = png::Encoder::new(&mut out, w, h);
        let (color, data): (png::ColorType, Vec<u8>) = match img {
            DynamicImage::ImageLuma8(g) => (png::ColorType::Grayscale, g.as_raw().clone()),
            DynamicImage::ImageLumaA8(g) => (png::ColorType::GrayscaleAlpha, g.as_raw().clone()),
            DynamicImage::ImageRgb8(g) => (png::ColorType::Rgb, g.as_raw().clone()),
            other if other.color().has_alpha() => (png::ColorType::Rgba, other.to_rgba8().into_raw()),
            other => (png::ColorType::Rgb, other.to_rgb8().into_raw()),
        };
        enc.set_color(color);
        enc.set_depth(png::BitDepth::Eight);
        enc.set_compression(png::Compression::High);
        if let Some(dpi) = dpi {
            let ppm = (dpi as f64 / 0.0254).round() as u32;
            enc.set_pixel_dims(Some(png::PixelDimensions { xppu: ppm, yppu: ppm, unit: png::Unit::Meter }));
        }
        let mut writer = enc.write_header().map_err(|e| Error::Image(e.to_string()))?;
        writer.write_image_data(&data).map_err(|e| Error::Image(e.to_string()))?;
    }
    Ok(out)
}

pub fn encode_webp(img: &DynamicImage) -> Result<Vec<u8>> {
    let mut out = Vec::new();
    let img = if img.color().has_alpha() { DynamicImage::ImageRgba8(img.to_rgba8()) } else { DynamicImage::ImageRgb8(img.to_rgb8()) };
    img.write_to(&mut Cursor::new(&mut out), ImageFormat::WebP)?;
    Ok(out)
}

/// Encode in the given (resolved) format.
pub fn encode(img: &DynamicImage, format: OutFormat, quality: u8, dpi: Option<u16>) -> Result<Vec<u8>> {
    match format {
        OutFormat::Png => encode_png(img, dpi),
        OutFormat::Webp => encode_webp(img),
        OutFormat::Jpeg | OutFormat::Same => encode_jpeg(img, quality, dpi),
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PhotoInfo {
    pub width: u32,
    pub height: u32,
    pub size_bytes: u64,
    pub format: String,
    pub has_location: bool,
    pub taken: Option<String>,
    pub camera: Option<String>,
    pub dpi: Option<u32>,
}

/// Facts about a photo for the UI (size, date taken, whether it contains GPS location).
pub fn info(path: &Path) -> Result<PhotoInfo> {
    let bytes = paths::read(path)?;
    let reader = ImageReader::new(Cursor::new(&bytes)).with_guessed_format().map_err(|e| Error::Image(e.to_string()))?;
    let format = reader.format().map(|f| format!("{f:?}").to_uppercase()).unwrap_or_else(|| "UNKNOWN".into());
    let (mut width, mut height) = reader.into_dimensions()?;
    let exif = exif::Reader::new().read_from_container(&mut Cursor::new(&bytes)).ok();
    let mut has_location = false;
    let mut taken = None;
    let mut camera = None;
    let mut dpi = None;
    if let Some(exif) = &exif {
        has_location = exif.fields().any(|f| f.ifd_num == exif::In::PRIMARY && f.tag.context() == exif::Context::Gps);
        taken = exif
            .get_field(exif::Tag::DateTimeOriginal, exif::In::PRIMARY)
            .map(|f| f.display_value().to_string());
        let make = exif.get_field(exif::Tag::Make, exif::In::PRIMARY).map(|f| f.display_value().to_string());
        let model = exif.get_field(exif::Tag::Model, exif::In::PRIMARY).map(|f| f.display_value().to_string());
        camera = match (make, model) {
            (Some(a), Some(b)) if b.contains(a.trim_matches('"')) => Some(b),
            (Some(a), Some(b)) => Some(format!("{a} {b}")),
            (a, b) => a.or(b),
        }
        .map(|s| s.replace('"', "").trim().to_string());
        if let Some(f) = exif.get_field(exif::Tag::Orientation, exif::In::PRIMARY) {
            if matches!(f.value.get_uint(0), Some(5..=8)) {
                std::mem::swap(&mut width, &mut height);
            }
        }
        dpi = exif.get_field(exif::Tag::XResolution, exif::In::PRIMARY).and_then(|f| match &f.value {
            exif::Value::Rational(v) if !v.is_empty() && v[0].denom != 0 => Some(v[0].num / v[0].denom),
            _ => None,
        });
    }
    if dpi.is_none() {
        if let Some(d) = jfif_dpi(&bytes) {
            dpi = Some(d as u32);
        }
    }
    Ok(PhotoInfo { width, height, size_bytes: bytes.len() as u64, format, has_location, taken, camera, dpi })
}

fn jfif_dpi(bytes: &[u8]) -> Option<u16> {
    if bytes.len() > 18 && bytes[0..2] == [0xFF, 0xD8] && bytes[2..4] == [0xFF, 0xE0] && &bytes[6..11] == b"JFIF\0" {
        let unit = bytes[13];
        let x = u16::from_be_bytes([bytes[14], bytes[15]]);
        return match unit {
            1 => Some(x),
            2 => Some((x as f32 * 2.54).round() as u16),
            _ => None,
        };
    }
    None
}

#[cfg(test)]
pub(crate) mod testutil {
    use image::{DynamicImage, Rgb, RgbImage};

    /// A colourful gradient photo that compresses like a real picture.
    pub fn photo(w: u32, h: u32) -> DynamicImage {
        let img = RgbImage::from_fn(w, h, |x, y| {
            let n = ((x * 7919 + y * 104729) % 31) as u8;
            Rgb([(x * 255 / w.max(1)) as u8 ^ n, (y * 255 / h.max(1)) as u8, ((x + y) % 256) as u8 ^ (n / 2)])
        });
        DynamicImage::ImageRgb8(img)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn jpeg_header_and_dpi() {
        let img = testutil::photo(120, 80);
        let bytes = encode_jpeg(&img, 85, Some(300)).unwrap();
        let info = jpeg_info(&bytes).unwrap();
        assert_eq!((info.width, info.height, info.components), (120, 80, 3));
        assert_eq!(jfif_dpi(&bytes), Some(300));
        let png = encode_png(&img, Some(300)).unwrap();
        let back = image::load_from_memory(&png).unwrap();
        assert_eq!(back.dimensions(), (120, 80));
    }

    #[test]
    fn resizes() {
        let img = testutil::photo(400, 300);
        assert_eq!(resize_exact(&img, (200, 100)).unwrap().dimensions(), (200, 100));
        assert_eq!(resize_fit_within(&img, 100).dimensions(), (100, 75));
    }
}
