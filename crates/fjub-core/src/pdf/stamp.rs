//! Draw on top of existing pages: text watermark, page numbers, signature / stamp image.

use std::path::{Path, PathBuf};

use image::GenericImageView;
use lopdf::{dictionary, Dictionary, Document, Object, ObjectId, Stream};
use serde::Deserialize;

use super::{open, page_box, page_rotation, save};
use crate::{photo, ranges, Error, Progress, Result};

/// Where on the page something goes (as the reader sees the page).
#[derive(Debug, Clone, Copy, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub enum Position {
    TopLeft,
    TopCenter,
    TopRight,
    MiddleLeft,
    Center,
    MiddleRight,
    BottomLeft,
    BottomCenter,
    BottomRight,
}

impl Position {
    /// (horizontal, vertical) anchors: 0 = left/bottom, 0.5 = middle, 1 = right/top.
    fn anchors(self) -> (f32, f32) {
        use Position::*;
        match self {
            TopLeft => (0.0, 1.0),
            TopCenter => (0.5, 1.0),
            TopRight => (1.0, 1.0),
            MiddleLeft => (0.0, 0.5),
            Center => (0.5, 0.5),
            MiddleRight => (1.0, 0.5),
            BottomLeft => (0.0, 0.0),
            BottomCenter => (0.5, 0.0),
            BottomRight => (1.0, 0.0),
        }
    }

    /// Lower-left corner for a box of `w`×`h` on a `pw`×`ph` page with `margin`.
    fn place(self, pw: f32, ph: f32, w: f32, h: f32, margin: f32) -> (f32, f32) {
        let (ax, ay) = self.anchors();
        let x = margin + ax * (pw - 2.0 * margin - w);
        let y = margin + ay * (ph - 2.0 * margin - h);
        (x, y)
    }
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WatermarkOptions {
    pub text: String,
    #[serde(default = "default_wm_size")]
    pub font_size: f32,
    /// 0.0 (invisible) – 1.0 (solid).
    #[serde(default = "default_opacity")]
    pub opacity: f32,
    /// Counter-clockwise angle in degrees. 45 = classic diagonal.
    #[serde(default = "default_angle")]
    pub angle: f32,
    /// Hex colour, e.g. `#d32f2f`.
    #[serde(default = "default_color")]
    pub color: String,
    #[serde(default = "default_center")]
    pub position: Position,
    /// Page selection; empty = all pages.
    #[serde(default)]
    pub pages: String,
    #[serde(default)]
    pub password: Option<String>,
}

fn default_wm_size() -> f32 { 60.0 }
fn default_opacity() -> f32 { 0.25 }
fn default_angle() -> f32 { 45.0 }
fn default_color() -> String { "#9e9e9e".into() }
fn default_center() -> Position { Position::Center }

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PageNumberOptions {
    /// Use `{n}` for the page number and `{total}` for the page count.
    #[serde(default = "default_format")]
    pub format: String,
    #[serde(default = "default_bottom")]
    pub position: Position,
    #[serde(default = "default_pn_size")]
    pub font_size: f32,
    #[serde(default = "one")]
    pub start_at: u32,
    /// Don't number the first page (cover).
    #[serde(default)]
    pub skip_first: bool,
    #[serde(default = "default_margin")]
    pub margin_mm: f32,
    #[serde(default)]
    pub password: Option<String>,
}

fn default_format() -> String { "{n}".into() }
fn default_bottom() -> Position { Position::BottomCenter }
fn default_pn_size() -> f32 { 11.0 }
fn one() -> u32 { 1 }
fn default_margin() -> f32 { 10.0 }

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SignatureOptions {
    pub image: PathBuf,
    /// Width of the image on the page in millimetres.
    #[serde(default = "default_sig_width")]
    pub width_mm: f32,
    #[serde(default = "default_sig_pos")]
    pub position: Position,
    /// Pages to place it on; empty = last page.
    #[serde(default)]
    pub pages: String,
    #[serde(default = "default_margin")]
    pub margin_mm: f32,
    /// Make near-white pixels transparent (good for photos of signatures on paper).
    #[serde(default = "yes")]
    pub remove_white: bool,
    #[serde(default)]
    pub password: Option<String>,
}

fn default_sig_width() -> f32 { 50.0 }
fn default_sig_pos() -> Position { Position::BottomRight }
fn yes() -> bool { true }

const MM: f32 = 72.0 / 25.4;
const FONT: &[u8] = b"FJBFont";
const GS: &[u8] = b"FJBGs";
const IMG: &[u8] = b"FJBImg";

/// Helvetica glyph widths (1/1000 em) for ASCII 32..=126.
const HELVETICA: [u16; 95] = [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556,
    556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667,
    556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556,
    556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722,
    500, 500, 500, 334, 260, 334, 584,
];

/// Encode text for a WinAnsi Type1 font; characters it cannot show become '?'.
fn encode_text(text: &str) -> Vec<u8> {
    text.chars().map(|c| if (c as u32) < 256 && !c.is_control() { c as u8 } else { b'?' }).collect()
}

fn text_width(bytes: &[u8], size: f32) -> f32 {
    bytes
        .iter()
        .map(|&b| if (32..=126).contains(&b) { HELVETICA[(b - 32) as usize] as f32 } else { 556.0 })
        .sum::<f32>()
        * size
        / 1000.0
}

fn pdf_string(bytes: &[u8]) -> String {
    let mut s = String::from("(");
    for &b in bytes {
        match b {
            b'(' | b')' | b'\\' => {
                s.push('\\');
                s.push(b as char);
            }
            32..=126 => s.push(b as char),
            _ => s.push_str(&format!("\\{b:03o}")),
        }
    }
    s.push(')');
    s
}

fn parse_color(hex: &str) -> [f32; 3] {
    let h = hex.trim().trim_start_matches('#');
    if h.len() == 6 {
        if let Ok(v) = u32::from_str_radix(h, 16) {
            return [((v >> 16) & 255) as f32 / 255.0, ((v >> 8) & 255) as f32 / 255.0, (v & 255) as f32 / 255.0];
        }
    }
    [0.5, 0.5, 0.5]
}

/// Page geometry as seen by the reader (after /Rotate).
struct View {
    width: f32,
    height: f32,
    /// `cm` matrix mapping reader coordinates to PDF user space.
    cm: [f32; 6],
}

fn view(doc: &Document, page_id: ObjectId) -> Result<View> {
    let [x0, y0, x1, y1] = page_box(doc, page_id)?;
    let (w, h) = (x1 - x0, y1 - y0);
    let (width, height, m) = match page_rotation(doc, page_id) {
        90 => (h, w, [0.0, 1.0, -1.0, 0.0, w, 0.0]),
        180 => (w, h, [-1.0, 0.0, 0.0, -1.0, w, h]),
        270 => (h, w, [0.0, -1.0, 1.0, 0.0, 0.0, h]),
        _ => (w, h, [1.0, 0.0, 0.0, 1.0, 0.0, 0.0]),
    };
    Ok(View { width, height, cm: [m[0], m[1], m[2], m[3], m[4] + x0, m[5] + y0] })
}

fn fmt(v: f32) -> String {
    let s = format!("{v:.3}");
    let s = s.trim_end_matches('0').trim_end_matches('.');
    if s == "-0" { "0".into() } else { s.into() }
}

/// Give the page its own Resources dictionary (copying inherited/shared ones) and add ours.
fn add_resources(doc: &mut Document, page_id: ObjectId, add: &[(&[u8], &[u8], Object)]) -> Result<()> {
    let resources = super::inherited(doc, page_id, b"Resources");
    let mut res: Dictionary = match resources {
        Some(Object::Reference(id)) => doc.get_dictionary(id).cloned().unwrap_or_default(),
        Some(Object::Dictionary(d)) => d,
        _ => Dictionary::new(),
    };
    for (category, name, value) in add {
        let mut sub: Dictionary = match res.get(category) {
            Ok(Object::Reference(id)) => doc.get_dictionary(*id).cloned().unwrap_or_default(),
            Ok(Object::Dictionary(d)) => d.clone(),
            _ => Dictionary::new(),
        };
        sub.set(name.to_vec(), value.clone());
        res.set(category.to_vec(), Object::Dictionary(sub));
    }
    doc.get_dictionary_mut(page_id)?.set("Resources", Object::Dictionary(res));
    Ok(())
}

/// Append drawing commands on top of the page, isolated from the page's own graphics state.
fn overlay(doc: &mut Document, page_id: ObjectId, ops: String) -> Result<()> {
    let open_id = doc.add_object(Stream::new(dictionary! {}, b"q\n".to_vec()));
    let mut close = Stream::new(dictionary! {}, format!("Q\n{ops}").into_bytes());
    let _ = close.compress();
    let close_id = doc.add_object(close);
    let existing = doc.get_page_contents(page_id);
    let mut contents: Vec<Object> = vec![Object::Reference(open_id)];
    contents.extend(existing.into_iter().map(Object::Reference));
    contents.push(Object::Reference(close_id));
    doc.get_dictionary_mut(page_id)?.set("Contents", Object::Array(contents));
    Ok(())
}

fn font(doc: &mut Document) -> ObjectId {
    doc.add_object(dictionary! {
        "Type" => "Font", "Subtype" => "Type1", "BaseFont" => "Helvetica", "Encoding" => "WinAnsiEncoding",
    })
}

pub fn watermark(input: &Path, output: &Path, opts: &WatermarkOptions, progress: &Progress) -> Result<u64> {
    if opts.text.trim().is_empty() {
        return Err(Error::invalid("Type the watermark text"));
    }
    let mut doc = open(input, opts.password.as_deref())?;
    let pages = doc.get_pages();
    let selected = ranges::parse_pages(&opts.pages, pages.len() as u32)?;
    let font_id = font(&mut doc);
    let gs_id = doc.add_object(dictionary! {
        "Type" => "ExtGState", "ca" => opts.opacity.clamp(0.0, 1.0), "CA" => opts.opacity.clamp(0.0, 1.0),
    });
    let text = encode_text(opts.text.trim());
    let size = opts.font_size.clamp(4.0, 400.0);
    let [r, g, b] = parse_color(&opts.color);
    let (sin, cos) = opts.angle.to_radians().sin_cos();
    for (i, n) in selected.iter().enumerate() {
        progress.item(i, selected.len(), "Adding watermark")?;
        let page_id = pages[n];
        let v = view(&doc, page_id)?;
        let tw = text_width(&text, size);
        let th = size * 0.7;
        // Bounding box of the rotated text so we can anchor it like any other box.
        let bw = (tw * cos).abs() + (th * sin).abs();
        let bh = (tw * sin).abs() + (th * cos).abs();
        let (bx, by) = opts.position.place(v.width, v.height, bw, bh, 24.0);
        let (cx, cy) = (bx + bw / 2.0, by + bh / 2.0);
        let tx = cx - cos * tw / 2.0 + sin * th / 2.0;
        let ty = cy - sin * tw / 2.0 - cos * th / 2.0;
        let c = &v.cm;
        let ops = format!(
            "q {} {} {} {} {} {} cm /{} gs BT /{} {} Tf {} {} {} rg {} {} {} {} {} {} Tm {} Tj ET Q\n",
            fmt(c[0]), fmt(c[1]), fmt(c[2]), fmt(c[3]), fmt(c[4]), fmt(c[5]),
            String::from_utf8_lossy(GS), String::from_utf8_lossy(FONT), fmt(size),
            fmt(r), fmt(g), fmt(b),
            fmt(cos), fmt(sin), fmt(-sin), fmt(cos), fmt(tx), fmt(ty),
            pdf_string(&text)
        );
        add_resources(&mut doc, page_id, &[(b"Font", FONT, font_id.into()), (b"ExtGState", GS, gs_id.into())])?;
        overlay(&mut doc, page_id, ops)?;
    }
    save(&mut doc, output)
}

pub fn page_numbers(input: &Path, output: &Path, opts: &PageNumberOptions, progress: &Progress) -> Result<u64> {
    let mut doc = open(input, opts.password.as_deref())?;
    let pages = doc.get_pages();
    let total_pages = pages.len() as u32;
    let font_id = font(&mut doc);
    let size = opts.font_size.clamp(4.0, 72.0);
    let margin = opts.margin_mm.max(0.0) * MM;
    let first = if opts.skip_first { 2 } else { 1 };
    let shown_total = opts.start_at + (total_pages - first);
    for n in first..=total_pages {
        progress.item(n as usize, total_pages as usize, "Numbering pages")?;
        let page_id = pages[&n];
        let v = view(&doc, page_id)?;
        let number = opts.start_at + (n - first);
        let label = opts.format.replace("{n}", &number.to_string()).replace("{total}", &shown_total.to_string());
        let text = encode_text(&label);
        let (x, y) = opts.position.place(v.width, v.height, text_width(&text, size), size * 0.72, margin);
        let c = &v.cm;
        let ops = format!(
            "q {} {} {} {} {} {} cm BT /{} {} Tf 0.2 0.2 0.2 rg {} {} Td {} Tj ET Q\n",
            fmt(c[0]), fmt(c[1]), fmt(c[2]), fmt(c[3]), fmt(c[4]), fmt(c[5]),
            String::from_utf8_lossy(FONT), fmt(size), fmt(x), fmt(y), pdf_string(&text)
        );
        add_resources(&mut doc, page_id, &[(b"Font", FONT, font_id.into())])?;
        overlay(&mut doc, page_id, ops)?;
    }
    save(&mut doc, output)
}

pub fn signature(input: &Path, output: &Path, opts: &SignatureOptions, progress: &Progress) -> Result<u64> {
    let mut doc = open(input, opts.password.as_deref())?;
    let pages = doc.get_pages();
    let count = pages.len() as u32;
    let selected = if opts.pages.trim().is_empty() { vec![count] } else { ranges::parse_pages(&opts.pages, count)? };
    progress.step(0.1, "Preparing signature")?;
    let img = photo::load_oriented(&opts.image)?;
    let img = photo::resize_fit_within(&img, 1200);
    let rgba = img.to_rgba8();
    let (iw, ih) = img.dimensions();
    let mut rgb = Vec::with_capacity((iw * ih * 3) as usize);
    let mut alpha = Vec::with_capacity((iw * ih) as usize);
    for p in rgba.pixels() {
        let [r, g, b, a] = p.0;
        let mut a = a;
        if opts.remove_white {
            let lum = (r as u32 * 299 + g as u32 * 587 + b as u32 * 114) / 1000;
            // Smooth ramp: paper (bright) → transparent, ink (dark) → opaque.
            let k = if lum >= 215 { 0 } else if lum <= 150 { 255 } else { (215 - lum) * 255 / 65 };
            a = ((a as u32 * k) / 255) as u8;
        }
        rgb.extend_from_slice(&[r, g, b]);
        alpha.push(a);
    }
    let mut smask = Stream::new(
        dictionary! { "Type" => "XObject", "Subtype" => "Image", "Width" => iw as i64, "Height" => ih as i64,
            "ColorSpace" => "DeviceGray", "BitsPerComponent" => 8 },
        alpha,
    );
    smask.compress()?;
    let smask_id = doc.add_object(smask);
    let mut image = Stream::new(
        dictionary! { "Type" => "XObject", "Subtype" => "Image", "Width" => iw as i64, "Height" => ih as i64,
            "ColorSpace" => "DeviceRGB", "BitsPerComponent" => 8, "SMask" => smask_id },
        rgb,
    );
    image.compress()?;
    let image_id = doc.add_object(image);
    let w = opts.width_mm.clamp(5.0, 400.0) * MM;
    let h = w * ih as f32 / iw as f32;
    let margin = opts.margin_mm.max(0.0) * MM;
    for (i, n) in selected.iter().enumerate() {
        progress.item(i, selected.len(), "Placing signature")?;
        let page_id = pages[n];
        let v = view(&doc, page_id)?;
        let (x, y) = opts.position.place(v.width, v.height, w, h, margin);
        let c = &v.cm;
        let ops = format!(
            "q {} {} {} {} {} {} cm {} 0 0 {} {} {} cm /{} Do Q\n",
            fmt(c[0]), fmt(c[1]), fmt(c[2]), fmt(c[3]), fmt(c[4]), fmt(c[5]),
            fmt(w), fmt(h), fmt(x), fmt(y), String::from_utf8_lossy(IMG)
        );
        add_resources(&mut doc, page_id, &[(b"XObject", IMG, image_id.into())])?;
        overlay(&mut doc, page_id, ops)?;
    }
    save(&mut doc, output)
}


#[cfg(test)]
mod tests {
    use super::*;
    use crate::pdf::testutil::sample;

    #[test]
    fn stamps_text() {
        let dir = tempfile::tempdir().unwrap();
        let input = dir.path().join("in.pdf");
        crate::pdf::save(&mut sample(3, "S"), &input).unwrap();
        let out = dir.path().join("wm.pdf");
        watermark(
            &input,
            &out,
            &WatermarkOptions {
                text: "CONFIDENTIAL".into(), font_size: 60.0, opacity: 0.3, angle: 45.0,
                color: "#ff0000".into(), position: Position::Center, pages: "".into(), password: None,
            },
            &Progress::none(),
        )
        .unwrap();
        let doc = lopdf::Document::load(&out).unwrap();
        let text = doc.extract_text(&[2]).unwrap();
        assert!(text.contains("CONFIDENTIAL") && text.contains("S page 2"), "{text}");

        let out2 = dir.path().join("pn.pdf");
        page_numbers(
            &input,
            &out2,
            &PageNumberOptions {
                format: "Page {n} of {total}".into(), position: Position::BottomCenter, font_size: 10.0,
                start_at: 1, skip_first: false, margin_mm: 10.0, password: None,
            },
            &Progress::none(),
        )
        .unwrap();
        let doc = lopdf::Document::load(&out2).unwrap();
        assert!(doc.extract_text(&[3]).unwrap().contains("Page 3 of 3"));
    }

    #[test]
    fn widths() {
        assert_eq!(text_width(b"00", 10.0), 11.12);
        assert_eq!(pdf_string(b"a(b)"), "(a\\(b\\))");
    }
}
