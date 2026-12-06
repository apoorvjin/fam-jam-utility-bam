//! PDF tools: merge, split, organize, compress, convert, stamp, protect.

pub mod assemble;
pub mod compress;
pub mod from_images;
pub mod ops;
pub mod security;
pub mod stamp;

use std::path::Path;

use lopdf::{Document, Object, ObjectId, SaveOptions};
use serde::Serialize;

use crate::{paths, Error, Result};

/// Open a PDF, handling password-protected files.
pub fn open(path: &Path, password: Option<&str>) -> Result<Document> {
    let bytes = paths::read(path)?;
    open_bytes(&bytes, password)
}

pub fn open_bytes(bytes: &[u8], password: Option<&str>) -> Result<Document> {
    let password = password.filter(|p| !p.is_empty());
    let result = match password {
        Some(pw) => Document::load_mem_with_options(bytes, lopdf::LoadOptions::with_password(pw)),
        None => Document::load_mem(bytes),
    };
    let doc = match result {
        Ok(doc) => doc,
        Err(e) => {
            let msg = e.to_string().to_lowercase();
            if msg.contains("password") || msg.contains("decrypt") || msg.contains("encrypt") {
                return Err(if password.is_some() { Error::WrongPassword } else { Error::PasswordRequired });
            }
            return Err(e.into());
        }
    };
    if doc.is_encrypted() {
        // Still encrypted: the (empty) password did not unlock it.
        return Err(if password.is_some() { Error::WrongPassword } else { Error::PasswordRequired });
    }
    if doc.get_pages().is_empty() {
        return Err(Error::Pdf("it has no pages".into()));
    }
    Ok(doc)
}

/// Save with modern compact structure (object + xref streams), atomically.
pub fn save(doc: &mut Document, path: &Path) -> Result<u64> {
    let bytes = to_bytes(doc)?;
    paths::write_atomic(path, &bytes)?;
    Ok(bytes.len() as u64)
}

pub fn to_bytes(doc: &mut Document) -> Result<Vec<u8>> {
    doc.change_producer("Fam Jam Utility Bam");
    let mut out = Vec::new();
    let opts = SaveOptions::builder().use_object_streams(true).use_xref_streams(true).compression_level(9).build();
    if doc.save_with_options(&mut out, opts).is_err() {
        out.clear();
        doc.save_to(&mut out).map_err(|e| Error::Pdf(e.to_string()))?;
    }
    Ok(out)
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PdfInfo {
    pub pages: u32,
    pub size_bytes: u64,
    pub encrypted: bool,
    pub title: Option<String>,
    /// Width × height of the first page in points (1/72 inch).
    pub first_page_size: Option<(f32, f32)>,
}

/// Quick facts about a PDF (page count etc). Returns `encrypted = true` and
/// `pages = 0` when a password is needed.
pub fn info(path: &Path, password: Option<&str>) -> Result<PdfInfo> {
    let size_bytes = paths::file_size(path);
    match open(path, password) {
        Ok(doc) => {
            let pages = doc.get_pages();
            let first = pages.values().next().copied();
            let title = doc
                .trailer
                .get(b"Info")
                .ok()
                .and_then(|o| doc.dereference(o).ok())
                .and_then(|(_, o)| o.as_dict().ok())
                .and_then(|d| d.get(b"Title").ok())
                .and_then(|t| t.as_str().ok())
                .map(|b| String::from_utf8_lossy(b).trim().to_string())
                .filter(|t| !t.is_empty());
            Ok(PdfInfo {
                pages: pages.len() as u32,
                size_bytes,
                encrypted: false,
                title,
                first_page_size: first.and_then(|id| page_box(&doc, id).ok()).map(|b| (b[2] - b[0], b[3] - b[1])),
            })
        }
        Err(Error::PasswordRequired) => {
            Ok(PdfInfo { pages: 0, size_bytes, encrypted: true, title: None, first_page_size: None })
        }
        Err(e) => Err(e),
    }
}

/// Look up an attribute on a page, walking up the page tree for inherited values.
pub(crate) fn inherited(doc: &Document, page_id: ObjectId, key: &[u8]) -> Option<Object> {
    let mut current = page_id;
    for _ in 0..64 {
        let node = doc.get_dictionary(current).ok()?;
        if let Ok(value) = node.get(key) {
            if !matches!(value, Object::Null) {
                return Some(value.clone());
            }
        }
        current = node.get(b"Parent").ok()?.as_reference().ok()?;
    }
    None
}

pub(crate) fn num(doc: &Document, o: &Object) -> f32 {
    let o = doc.dereference(o).map(|(_, o)| o).unwrap_or(o);
    match o {
        Object::Integer(i) => *i as f32,
        Object::Real(r) => *r as f32,
        _ => 0.0,
    }
}

/// The page's MediaBox as [x0, y0, x1, y1], normalised.
pub(crate) fn page_box(doc: &Document, page_id: ObjectId) -> Result<[f32; 4]> {
    let mb = inherited(doc, page_id, b"CropBox")
        .or_else(|| inherited(doc, page_id, b"MediaBox"))
        .ok_or_else(|| Error::Pdf("page has no size".into()))?;
    let mb = doc.dereference(&mb).map(|(_, o)| o.clone()).unwrap_or(mb);
    let arr = mb.as_array().map_err(|_| Error::Pdf("bad page size".into()))?;
    if arr.len() != 4 {
        return Err(Error::Pdf("bad page size".into()));
    }
    let v: Vec<f32> = arr.iter().map(|o| num(doc, o)).collect();
    Ok([v[0].min(v[2]), v[1].min(v[3]), v[0].max(v[2]), v[1].max(v[3])])
}

pub(crate) fn page_rotation(doc: &Document, page_id: ObjectId) -> i64 {
    inherited(doc, page_id, b"Rotate").map(|o| num(doc, &o) as i64).unwrap_or(0).rem_euclid(360)
}

#[cfg(test)]
pub(crate) mod testutil {
    use lopdf::content::{Content, Operation};
    use lopdf::{dictionary, Document, Object, Stream};

    /// Build a simple PDF with `n` pages, each showing "Page i" and a given width.
    pub fn sample(n: u32, label: &str) -> Document {
        let mut doc = Document::with_version("1.7");
        let pages_id = doc.new_object_id();
        let font_id = doc.add_object(dictionary! {
            "Type" => "Font", "Subtype" => "Type1", "BaseFont" => "Helvetica",
        });
        let resources_id = doc.add_object(dictionary! { "Font" => dictionary! { "F1" => font_id } });
        let mut kids = vec![];
        for i in 1..=n {
            let content = Content {
                operations: vec![
                    Operation::new("BT", vec![]),
                    Operation::new("Tf", vec!["F1".into(), 36.into()]),
                    Operation::new("Td", vec![72.into(), 700.into()]),
                    Operation::new("Tj", vec![Object::string_literal(format!("{label} page {i}"))]),
                    Operation::new("ET", vec![]),
                ],
            };
            let content_id = doc.add_object(Stream::new(dictionary! {}, content.encode().unwrap()));
            let page_id = doc.add_object(dictionary! {
                "Type" => "Page", "Parent" => pages_id, "Contents" => content_id,
            });
            kids.push(page_id.into());
        }
        doc.objects.insert(
            pages_id,
            Object::Dictionary(dictionary! {
                "Type" => "Pages", "Kids" => kids, "Count" => n as i64,
                "Resources" => resources_id,
                "MediaBox" => vec![0.into(), 0.into(), 595.into(), 842.into()],
            }),
        );
        let catalog_id = doc.add_object(dictionary! { "Type" => "Catalog", "Pages" => pages_id });
        doc.trailer.set("Root", catalog_id);
        doc
    }

    pub fn page_text(doc: &Document, page: u32) -> String {
        doc.extract_text(&[page]).unwrap_or_default()
    }
}
