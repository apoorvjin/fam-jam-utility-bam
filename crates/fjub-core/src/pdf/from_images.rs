//! Photos / scans → one PDF.

use std::path::{Path, PathBuf};

use image::{DynamicImage, GenericImageView};
use lopdf::content::{Content, Operation};
use lopdf::{dictionary, Document, Object, Stream};
use serde::Deserialize;

use crate::photo::{self, jpeg_info};
use crate::{paths, Error, Progress, Result};

#[derive(Debug, Clone, Copy, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub enum PageSize {
    /// Page is exactly the size of the photo (at 150 dpi).
    Fit,
    A4,
    Letter,
    Legal,
}

#[derive(Debug, Clone, Copy, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub enum Orientation {
    Auto,
    Portrait,
    Landscape,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImagesToPdfOptions {
    pub page_size: PageSize,
    pub orientation: Orientation,
    /// Margin around each photo, in millimetres.
    #[serde(default)]
    pub margin_mm: f32,
    /// Re-encode photos at this JPEG quality to keep the PDF small. `None` keeps originals.
    #[serde(default)]
    pub jpeg_quality: Option<u8>,
}

const MM: f32 = 72.0 / 25.4;

fn page_dims(size: PageSize) -> Option<(f32, f32)> {
    match size {
        PageSize::Fit => None,
        PageSize::A4 => Some((210.0 * MM, 297.0 * MM)),
        PageSize::Letter => Some((612.0, 792.0)),
        PageSize::Legal => Some((612.0, 1008.0)),
    }
}

/// An image ready to embed: the XObject stream and its pixel size.
struct Embedded {
    stream: Stream,
    width: u32,
    height: u32,
}

fn embed(path: &Path, quality: Option<u8>) -> Result<Embedded> {
    let bytes = paths::read(path)?;
    // Fast path: an upright JPEG goes in untouched (no quality loss, tiny and quick).
    if quality.is_none() {
        if let Some(info) = jpeg_info(&bytes) {
            if photo::exif_orientation(&bytes) <= 1 && (info.components == 1 || info.components == 3) {
                let cs = if info.components == 1 { "DeviceGray" } else { "DeviceRGB" };
                let stream = Stream::new(
                    dictionary! {
                        "Type" => "XObject", "Subtype" => "Image",
                        "Width" => info.width as i64, "Height" => info.height as i64,
                        "ColorSpace" => cs, "BitsPerComponent" => 8, "Filter" => "DCTDecode",
                    },
                    bytes,
                )
                .with_compression(false);
                return Ok(Embedded { stream, width: info.width, height: info.height });
            }
        }
    }
    let img = photo::load_oriented(path)?;
    let is_jpeg = jpeg_info(&bytes).is_some();
    let img = photo::flatten_alpha(img, [255, 255, 255]);
    let (w, h) = img.dimensions();
    let gray = matches!(img, DynamicImage::ImageLuma8(_));
    match quality.or(if is_jpeg { Some(90) } else { None }) {
        Some(q) => {
            let data = photo::encode_jpeg(&img, q, None)?;
            let cs = if gray { "DeviceGray" } else { "DeviceRGB" };
            let stream = Stream::new(
                dictionary! {
                    "Type" => "XObject", "Subtype" => "Image", "Width" => w as i64, "Height" => h as i64,
                    "ColorSpace" => cs, "BitsPerComponent" => 8, "Filter" => "DCTDecode",
                },
                data,
            )
            .with_compression(false);
            Ok(Embedded { stream, width: w, height: h })
        }
        None => {
            let (raw, cs) = if gray {
                (img.to_luma8().into_raw(), "DeviceGray")
            } else {
                (img.to_rgb8().into_raw(), "DeviceRGB")
            };
            let mut stream = Stream::new(
                dictionary! {
                    "Type" => "XObject", "Subtype" => "Image", "Width" => w as i64, "Height" => h as i64,
                    "ColorSpace" => cs, "BitsPerComponent" => 8,
                },
                raw,
            );
            stream.compress().map_err(Error::from)?;
            Ok(Embedded { stream, width: w, height: h })
        }
    }
}

pub fn images_to_pdf(inputs: &[PathBuf], opts: &ImagesToPdfOptions, output: &Path, progress: &Progress) -> Result<u64> {
    if inputs.is_empty() {
        return Err(Error::invalid("Add at least one photo"));
    }
    let mut doc = Document::with_version("1.7");
    let pages_id = doc.new_object_id();
    let mut kids = Vec::new();
    let margin = opts.margin_mm.max(0.0) * MM;
    for (i, path) in inputs.iter().enumerate() {
        progress.item(i, inputs.len(), &format!("Adding {}", paths::stem(path)))?;
        let e = embed(path, opts.jpeg_quality)?;
        let (iw, ih) = (e.width as f32, e.height as f32);
        let landscape_img = iw > ih;
        let (pw, ph) = match page_dims(opts.page_size) {
            None => (iw * 72.0 / 150.0 + 2.0 * margin, ih * 72.0 / 150.0 + 2.0 * margin),
            Some((a, b)) => {
                let landscape = match opts.orientation {
                    Orientation::Auto => landscape_img,
                    Orientation::Portrait => false,
                    Orientation::Landscape => true,
                };
                if landscape { (b, a) } else { (a, b) }
            }
        };
        let (aw, ah) = ((pw - 2.0 * margin).max(1.0), (ph - 2.0 * margin).max(1.0));
        let scale = (aw / iw).min(ah / ih);
        let (dw, dh) = (iw * scale, ih * scale);
        let (x, y) = ((pw - dw) / 2.0, (ph - dh) / 2.0);
        let image_id = doc.add_object(e.stream);
        let content = Content {
            operations: vec![
                Operation::new("q", vec![]),
                Operation::new("cm", vec![dw.into(), 0.into(), 0.into(), dh.into(), x.into(), y.into()]),
                Operation::new("Do", vec!["Im0".into()]),
                Operation::new("Q", vec![]),
            ],
        };
        let content_id = doc.add_object(Stream::new(dictionary! {}, content.encode()?));
        let page_id = doc.add_object(dictionary! {
            "Type" => "Page", "Parent" => pages_id,
            "MediaBox" => vec![0.into(), 0.into(), pw.into(), ph.into()],
            "Contents" => content_id,
            "Resources" => dictionary! { "XObject" => dictionary! { "Im0" => image_id } },
        });
        kids.push(Object::Reference(page_id));
    }
    let count = kids.len() as i64;
    doc.objects.insert(pages_id, Object::Dictionary(dictionary! { "Type" => "Pages", "Kids" => kids, "Count" => count }));
    let catalog_id = doc.add_object(dictionary! { "Type" => "Catalog", "Pages" => pages_id });
    doc.trailer.set("Root", catalog_id);
    progress.step(0.95, "Saving PDF")?;
    super::save(&mut doc, output)
}
