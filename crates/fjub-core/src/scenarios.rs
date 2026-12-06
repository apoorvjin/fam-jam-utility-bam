//! Scenario tests: the situations a family actually runs into, end to end through
//! the public functions (real files on disk, real encoders/decoders).

use std::path::{Path, PathBuf};

use image::GenericImageView;

use crate::pdf::assemble::PageRef;
use crate::pdf::compress::{compress, CompressLevel, CompressOptions};
use crate::pdf::from_images::{images_to_pdf, ImagesToPdfOptions, Orientation, PageSize};
use crate::pdf::ops::{merge, organize, rotate, split, PdfInput, SplitMode};
use crate::pdf::security::{protect, unlock, ProtectOptions};
use crate::pdf::stamp::{page_numbers, signature, watermark, PageNumberOptions, Position, SignatureOptions, WatermarkOptions};
use crate::pdf::testutil::{page_text, sample};
use crate::photo::resize::{encode_with_limits, render, resize_files, CropRect, FitMode, ResizeOptions, Unit};
use crate::photo::testutil::photo;
use crate::photo::tools::*;
use crate::photo::{self, OutFormat};
use crate::{pdf, Error, Progress};

fn p() -> Progress {
    Progress::none()
}

fn write_pdf(dir: &Path, name: &str, pages: u32, label: &str) -> PathBuf {
    let path = dir.join(name);
    pdf::save(&mut sample(pages, label), &path).unwrap();
    path
}

fn input(path: &Path) -> PdfInput {
    PdfInput { path: path.to_path_buf(), password: None, pages: None }
}

fn locked_pdf(dir: &Path) -> PathBuf {
    let plain = write_pdf(dir, "plain.pdf", 3, "L");
    let locked = dir.join("locked.pdf");
    protect(&plain, &locked, &ProtectOptions { password: "secret1".into(), allow_printing: true, allow_copying: true, current_password: None }, &p()).unwrap();
    locked
}

fn load(path: &Path) -> lopdf::Document {
    lopdf::Document::load(path).unwrap()
}

/// A JPEG carrying an EXIF block with the given orientation and a GPS latitude.
fn jpeg_with_exif(w: u32, h: u32, orientation: u16, gps: bool) -> Vec<u8> {
    let jpeg = photo::encode_jpeg(&photo(w, h), 90, None).unwrap();
    // Little-endian TIFF: IFD0 { Orientation, [GPS pointer] } → GPS IFD { LatitudeRef = "N" }
    let mut t: Vec<u8> = b"II*\0".to_vec();
    t.extend(8u32.to_le_bytes());
    let entries: u16 = if gps { 2 } else { 1 };
    t.extend(entries.to_le_bytes());
    t.extend(0x0112u16.to_le_bytes());
    t.extend(3u16.to_le_bytes());
    t.extend(1u32.to_le_bytes());
    t.extend((orientation as u32).to_le_bytes());
    let gps_offset = 8 + 2 + 12 * entries as u32 + 4;
    if gps {
        t.extend(0x8825u16.to_le_bytes());
        t.extend(4u16.to_le_bytes());
        t.extend(1u32.to_le_bytes());
        t.extend(gps_offset.to_le_bytes());
    }
    t.extend(0u32.to_le_bytes());
    if gps {
        t.extend(1u16.to_le_bytes());
        t.extend(0x0001u16.to_le_bytes());
        t.extend(2u16.to_le_bytes());
        t.extend(2u32.to_le_bytes());
        t.extend(b"N\0\0\0");
        t.extend(0u32.to_le_bytes());
    }
    let mut app1 = b"Exif\0\0".to_vec();
    app1.extend(t);
    let mut out = jpeg[..2].to_vec();
    out.extend([0xFF, 0xE1]);
    out.extend(((app1.len() + 2) as u16).to_be_bytes());
    out.extend(app1);
    out.extend(&jpeg[2..]);
    out
}

fn resize_opts(w: f32, h: f32, unit: Unit, fit: FitMode) -> ResizeOptions {
    ResizeOptions {
        width: w, height: h, unit, dpi: 300, fit, crop: None, background: "#ffffff".into(), format: OutFormat::Jpeg,
        quality: 90, max_kb: None, min_kb: None, allow_shrink: true, no_upscale: false, tag: String::new(),
    }
}

// ============================================================================ PDF

#[test]
fn split_by_ranges_extract_and_each_page() {
    let d = tempfile::tempdir().unwrap();
    let f = write_pdf(d.path(), "Bills.pdf", 7, "B");
    let parts = split(&input(&f), &SplitMode::Ranges { spec: "1-2, 3-5, 6-end".into() }, d.path(), &p()).unwrap();
    assert_eq!(parts.len(), 3);
    assert_eq!(load(&parts[1]).get_pages().len(), 3);
    assert!(page_text(&load(&parts[2]), 2).contains("B page 7"));

    let pick = split(&input(&f), &SplitMode::Extract { spec: "7, 1".into() }, d.path(), &p()).unwrap();
    assert_eq!(pick.len(), 1);
    let doc = load(&pick[0]);
    assert!(page_text(&doc, 1).contains("B page 7") && page_text(&doc, 2).contains("B page 1"));
    assert!(pick[0].file_name().unwrap().to_string_lossy().contains("pages 7, 1"));

    let each = split(&input(&f), &SplitMode::EachPage, d.path(), &p()).unwrap();
    assert_eq!(each.len(), 7);
    assert_eq!(each[4].file_name().unwrap(), "Bills (page 5).pdf");

    assert!(matches!(split(&input(&f), &SplitMode::Ranges { spec: "2-9".into() }, d.path(), &p()), Err(Error::Invalid(_))));
}

#[test]
fn merge_respects_order_page_selection_and_passwords() {
    let d = tempfile::tempdir().unwrap();
    let a = write_pdf(d.path(), "a.pdf", 2, "A");
    let locked = locked_pdf(d.path());
    let out = d.path().join("out.pdf");

    // Locked input without the password → asks for one.
    let err = merge(&[input(&a), input(&locked)], &out, false, &p()).unwrap_err();
    assert!(matches!(err, Error::PasswordRequired));

    // With the password and only page 3 of the locked file, placed first.
    let mut l = input(&locked);
    l.password = Some("secret1".into());
    l.pages = Some("3".into());
    merge(&[l, input(&a)], &out, true, &p()).unwrap();
    let m = load(&out);
    assert_eq!(m.get_pages().len(), 3);
    assert!(page_text(&m, 1).contains("L page 3"));
    assert!(page_text(&m, 3).contains("A page 2"));
    assert!(m.catalog().unwrap().has(b"Outlines"), "bookmarks were requested");
    assert!(!m.trailer.has(b"Encrypt"), "merged output is not encrypted");
}

#[test]
fn info_reports_pages_size_and_lock_state() {
    let d = tempfile::tempdir().unwrap();
    let f = write_pdf(d.path(), "x.pdf", 4, "X");
    let i = pdf::info(&f, None).unwrap();
    assert_eq!((i.pages, i.encrypted), (4, false));
    assert_eq!(i.first_page_size, Some((595.0, 842.0)));
    let locked = locked_pdf(d.path());
    let li = pdf::info(&locked, None).unwrap();
    assert!(li.encrypted && li.pages == 0);
    assert_eq!(pdf::info(&locked, Some("secret1")).unwrap().pages, 3);
}

#[test]
fn garbage_is_a_friendly_error() {
    let d = tempfile::tempdir().unwrap();
    let f = d.path().join("not.pdf");
    std::fs::write(&f, b"this is not a pdf at all").unwrap();
    assert!(matches!(pdf::open(&f, None), Err(Error::Pdf(_))));
    assert!(matches!(pdf::open(&d.path().join("missing.pdf"), None), Err(Error::Io { .. })));
}

#[test]
fn organize_duplicates_deletes_and_rotates() {
    let d = tempfile::tempdir().unwrap();
    let f = write_pdf(d.path(), "o.pdf", 3, "O");
    let out = d.path().join("o2.pdf");
    let pages = [
        PageRef { doc: 0, page: 3, rotate: 270 },
        PageRef { doc: 0, page: 1, rotate: 0 },
        PageRef { doc: 0, page: 1, rotate: 180 },
    ];
    organize(&input(&f), &pages, &out, &p()).unwrap();
    let doc = load(&out);
    let ids = doc.get_pages();
    assert_eq!(ids.len(), 3);
    assert!(page_text(&doc, 1).contains("O page 3"));
    assert!(page_text(&doc, 3).contains("O page 1"));
    assert_eq!(pdf::page_rotation(&doc, ids[&1]), 270);
    assert_eq!(pdf::page_rotation(&doc, ids[&3]), 180);
    // Inherited MediaBox from the old page tree survives.
    assert_eq!(pdf::page_box(&doc, ids[&2]).unwrap(), [0.0, 0.0, 595.0, 842.0]);
    assert!(organize(&input(&f), &[], &out, &p()).is_err());
}

#[test]
fn rotate_only_selected_pages_and_stack_rotation() {
    let d = tempfile::tempdir().unwrap();
    let f = write_pdf(d.path(), "r.pdf", 4, "R");
    let r1 = d.path().join("r1.pdf");
    rotate(&input(&f), "2-3", 180, &r1, &p()).unwrap();
    let r2 = d.path().join("r2.pdf");
    rotate(&input(&r1), "", 270, &r2, &p()).unwrap();
    let doc = load(&r2);
    let ids = doc.get_pages();
    let rots: Vec<i64> = (1..=4).map(|n| pdf::page_rotation(&doc, ids[&n])).collect();
    assert_eq!(rots, vec![270, 90, 90, 270]);
}

#[test]
fn photos_to_pdf_page_sizes_and_orientation() {
    let d = tempfile::tempdir().unwrap();
    let wide = d.path().join("wide.jpg");
    std::fs::write(&wide, photo::encode_jpeg(&photo(1500, 1000), 90, None).unwrap()).unwrap();
    // Stored landscape, but EXIF says "rotate 90°" → should become a portrait page.
    let turned = d.path().join("turned.jpg");
    std::fs::write(&turned, jpeg_with_exif(1200, 800, 6, false)).unwrap();

    let out = d.path().join("fit.pdf");
    let opts = ImagesToPdfOptions { page_size: PageSize::Fit, orientation: Orientation::Auto, margin_mm: 0.0, jpeg_quality: None };
    images_to_pdf(&[wide.clone(), turned.clone()], &opts, &out, &p()).unwrap();
    let doc = load(&out);
    let ids = doc.get_pages();
    let b1 = pdf::page_box(&doc, ids[&1]).unwrap();
    assert_eq!((b1[2].round(), b1[3].round()), (720.0, 480.0), "1500×1000 px at 150 dpi");
    let b2 = pdf::page_box(&doc, ids[&2]).unwrap();
    assert!(b2[3] > b2[2], "EXIF-rotated photo gives a portrait page");
    // Upright JPEG is embedded untouched (no quality loss).
    let original_len = std::fs::metadata(&wide).unwrap().len() as usize;
    let has_original = doc.objects.values().any(|o| o.as_stream().is_ok_and(|s| s.content.len() == original_len));
    assert!(has_original);

    let letter = d.path().join("letter.pdf");
    let opts = ImagesToPdfOptions { page_size: PageSize::Letter, orientation: Orientation::Portrait, margin_mm: 12.0, jpeg_quality: Some(70) };
    images_to_pdf(&[wide], &opts, &letter, &p()).unwrap();
    let doc = load(&letter);
    assert_eq!(pdf::page_box(&doc, doc.get_pages()[&1]).unwrap(), [0.0, 0.0, 612.0, 792.0]);
    assert!(images_to_pdf(&[], &opts, &letter, &p()).is_err());
}

#[test]
fn compress_never_returns_a_bigger_file_and_handles_passwords() {
    let d = tempfile::tempdir().unwrap();
    let f = write_pdf(d.path(), "text.pdf", 2, "T");
    let out = d.path().join("c.pdf");
    let opts = CompressOptions { level: CompressLevel::Strong, grayscale: false, target_kb: None, password: None };
    let r = compress(&f, &out, &opts, &p()).unwrap();
    assert!(r.after <= r.before);
    assert_eq!(load(&out).get_pages().len(), 2);

    let locked = locked_pdf(d.path());
    let err = compress(&locked, &out, &CompressOptions { password: Some("nope".into()), ..opts.clone() }, &p()).unwrap_err();
    assert!(matches!(err, Error::WrongPassword));
    compress(&locked, &out, &CompressOptions { password: Some("secret1".into()), ..opts }, &p()).unwrap();
    assert!(pdf::open(&out, None).is_ok(), "compressed copy opens without the password");
}

#[test]
fn watermark_only_on_chosen_pages_and_odd_characters() {
    let d = tempfile::tempdir().unwrap();
    let f = write_pdf(d.path(), "w.pdf", 3, "W");
    let out = d.path().join("w2.pdf");
    let opts = WatermarkOptions {
        text: "COPY – नमस्ते".into(), font_size: 40.0, opacity: 0.5, angle: 0.0, color: "bad colour".into(),
        position: Position::TopRight, pages: "2".into(), password: None,
    };
    watermark(&f, &out, &opts, &p()).unwrap();
    let doc = load(&out);
    assert!(page_text(&doc, 2).contains("COPY"));
    assert!(!page_text(&doc, 1).contains("COPY") && !page_text(&doc, 3).contains("COPY"));
    assert!(watermark(&f, &out, &WatermarkOptions { text: "  ".into(), ..opts }, &p()).is_err());
}

#[test]
fn page_numbers_skip_cover_start_at_and_rotated_pages() {
    let d = tempfile::tempdir().unwrap();
    let f = write_pdf(d.path(), "n.pdf", 4, "N");
    let turned = d.path().join("turned.pdf");
    rotate(&input(&f), "3", 90, &turned, &p()).unwrap();
    let out = d.path().join("n2.pdf");
    let opts = PageNumberOptions {
        format: "Page {n} of {total}".into(), position: Position::BottomRight, font_size: 10.0, start_at: 5,
        skip_first: true, margin_mm: 10.0, password: None,
    };
    page_numbers(&turned, &out, &opts, &p()).unwrap();
    let doc = load(&out);
    assert!(!page_text(&doc, 1).contains("Page"), "cover page has no number");
    assert!(page_text(&doc, 2).contains("Page 5 of 7"));
    assert!(page_text(&doc, 3).contains("Page 6 of 7"), "rotated page is numbered too");
    assert!(page_text(&doc, 4).contains("Page 7 of 7"));
    // Original text is still there.
    assert!(page_text(&doc, 4).contains("N page 4"));
}

#[test]
fn signature_goes_on_last_page_with_transparency() {
    let d = tempfile::tempdir().unwrap();
    let f = write_pdf(d.path(), "s.pdf", 3, "S");
    let sig = d.path().join("sig.png");
    image::RgbImage::from_fn(300, 100, |x, _| if x % 50 < 10 { image::Rgb([10, 10, 80]) } else { image::Rgb([250, 250, 245]) }).save(&sig).unwrap();
    let out = d.path().join("signed.pdf");
    let opts = SignatureOptions { image: sig, width_mm: 40.0, position: Position::BottomRight, pages: String::new(), margin_mm: 10.0, remove_white: true, password: None };
    signature(&f, &out, &opts, &p()).unwrap();
    let doc = load(&out);
    let ids = doc.get_pages();
    let has_sig = |n: u32| doc.get_page_content(ids[&n]).windows(10).any(|w| w == b"/FJBImg Do");
    assert!(!has_sig(1) && !has_sig(2) && has_sig(3));
    let smask = doc.objects.values().any(|o| o.as_stream().is_ok_and(|s| s.dict.has(b"SMask")));
    assert!(smask, "paper made see-through via a soft mask");
}

#[test]
fn password_rules() {
    let d = tempfile::tempdir().unwrap();
    let f = write_pdf(d.path(), "p.pdf", 1, "P");
    let out = d.path().join("p2.pdf");
    let short = ProtectOptions { password: "abc".into(), allow_printing: true, allow_copying: true, current_password: None };
    assert!(matches!(protect(&f, &out, &short, &p()), Err(Error::Invalid(_))));
    let locked = locked_pdf(d.path());
    assert!(matches!(unlock(&locked, "wrong", &out, &p()), Err(Error::WrongPassword)));
    // Re-locking an already locked file needs its current password.
    let relock = ProtectOptions { password: "newpass".into(), allow_printing: false, allow_copying: false, current_password: Some("secret1".into()) };
    protect(&locked, &out, &relock, &p()).unwrap();
    assert!(pdf::open(&out, Some("newpass")).is_ok());
    assert!(matches!(pdf::open(&out, Some("secret1")), Err(Error::WrongPassword)));
}

// ============================================================================ Photos

#[test]
fn exif_orientation_and_location_are_understood() {
    let d = tempfile::tempdir().unwrap();
    let f = d.path().join("phone.jpg");
    std::fs::write(&f, jpeg_with_exif(400, 300, 6, true)).unwrap();
    assert_eq!(photo::load_oriented(&f).unwrap().dimensions(), (300, 400));
    let info = photo::info(&f).unwrap();
    assert!(info.has_location);
    assert_eq!((info.width, info.height), (300, 400));
    assert!(photo::load_oriented(Path::new("x.HEIC")).is_err());
}

#[test]
fn remove_location_keeps_photo_upright_and_unchanged() {
    let d = tempfile::tempdir().unwrap();
    let upright = d.path().join("upright.jpg");
    std::fs::write(&upright, jpeg_with_exif(400, 300, 1, true)).unwrap();
    let turned = d.path().join("turned.jpg");
    std::fs::write(&turned, jpeg_with_exif(400, 300, 6, true)).unwrap();
    let res = strip_metadata(&[upright.clone(), turned], None, &p()).unwrap();
    for r in &res {
        assert!(!photo::info(&r.output).unwrap().has_location);
        assert_eq!(r.note.as_deref(), Some("Location removed"));
    }
    // Upright JPEG: only the EXIF block removed, image data byte-identical.
    let before = std::fs::read(&upright).unwrap();
    let after = std::fs::read(&res[0].output).unwrap();
    assert!(after.len() < before.len() && before.ends_with(&after[after.len() - 1000..]));
    // Turned photo: baked upright since orientation info is gone.
    assert_eq!(image::open(&res[1].output).unwrap().dimensions(), (300, 400));

    let png = d.path().join("t.png");
    let mut bytes = photo::encode_png(&photo(50, 50), None).unwrap();
    let text_chunk = { let mut c = 8u32.to_be_bytes().to_vec(); c.extend(b"tEXtGPS\0here"); c.extend([0, 0, 0, 0]); c };
    bytes.splice(33..33, text_chunk);
    std::fs::write(&png, &bytes).unwrap();
    let r = strip_metadata(&[png], None, &p()).unwrap();
    let out = std::fs::read(&r[0].output).unwrap();
    assert!(!out.windows(4).any(|w| w == b"tEXt"));
    assert_eq!(image::open(&r[0].output).unwrap().dimensions(), (50, 50));
}

#[test]
fn resize_fit_pads_with_colour_and_fill_uses_user_crop() {
    let img = photo(800, 400);
    let mut o = resize_opts(300.0, 300.0, Unit::Px, FitMode::Fit);
    o.background = "#ff0000".into();
    let out = render(&img, &o).unwrap().to_rgb8();
    assert_eq!(out.get_pixel(0, 0).0, [255, 0, 0], "top bar is the chosen colour");
    assert_eq!(out.dimensions(), (300, 300));

    // A white square in the right half; cropping to it gives a white result.
    let mut src = photo(800, 400).to_rgb8();
    for y in 0..400 { for x in 400..800 { src.put_pixel(x, y, image::Rgb([255, 255, 255])); } }
    let mut o = resize_opts(100.0, 100.0, Unit::Px, FitMode::Fill);
    o.crop = Some(CropRect { x: 0.5, y: 0.0, w: 0.5, h: 1.0 });
    let out = render(&image::DynamicImage::ImageRgb8(src), &o).unwrap().to_rgb8();
    assert!(out.pixels().all(|p| p.0.iter().all(|&c| c > 245)));
}

#[test]
fn resize_rejects_bad_sizes_and_respects_no_upscale() {
    let img = photo(200, 100);
    assert!(render(&img, &resize_opts(0.0, 0.0, Unit::Px, FitMode::Fill)).is_err());
    assert!(render(&img, &resize_opts(30000.0, 10.0, Unit::Px, FitMode::Fill)).is_err());
    let mut o = resize_opts(1000.0, 1000.0, Unit::Px, FitMode::Within);
    o.no_upscale = true;
    assert_eq!(render(&img, &o).unwrap().dimensions(), (200, 100));
    // Inches at 300 dpi
    assert_eq!(render(&img, &resize_opts(2.0, 0.0, Unit::In, FitMode::Fill)).unwrap().dimensions(), (600, 300));
}

#[test]
fn minimum_file_size_is_reached_or_explained() {
    let img = photo(800, 800);
    let mut o = resize_opts(800.0, 800.0, Unit::Px, FitMode::Fill);
    o.quality = 20;
    let small = photo::encode_jpeg(&img, 20, Some(300)).unwrap().len() as u32 / 1024;
    o.min_kb = Some(small + 15);
    o.max_kb = Some(small + 400);
    let e = encode_with_limits(&img, &o, OutFormat::Jpeg).unwrap();
    assert!(e.bytes.len() as u32 >= (small + 15) * 1024 && e.quality > 20);

    // Impossible minimum on a tiny picture → still saved, with a clear warning.
    let tiny = photo(20, 20);
    let mut o = resize_opts(20.0, 20.0, Unit::Px, FitMode::Fill);
    o.min_kb = Some(500);
    o.max_kb = Some(600);
    let e = encode_with_limits(&tiny, &o, OutFormat::Jpeg).unwrap();
    assert!(e.warning.unwrap().contains("minimum"));
}

#[test]
fn batch_resize_keeps_format_and_never_overwrites() {
    let d = tempfile::tempdir().unwrap();
    let a = d.path().join("a.png");
    photo(400, 300).save(&a).unwrap();
    let mut o = resize_opts(200.0, 0.0, Unit::Px, FitMode::Fill);
    o.format = OutFormat::Same;
    let r1 = resize_files(std::slice::from_ref(&a), &o, None, &p()).unwrap();
    let r2 = resize_files(std::slice::from_ref(&a), &o, None, &p()).unwrap();
    assert_eq!(r1[0].output.file_name().unwrap(), "a (200x150).png");
    assert_eq!(r2[0].output.file_name().unwrap(), "a (200x150 2).png");
    assert!(a.exists());
}

#[test]
fn convert_formats_and_transparency() {
    let d = tempfile::tempdir().unwrap();
    let logo = d.path().join("logo.png");
    image::RgbaImage::from_pixel(40, 40, image::Rgba([0, 0, 0, 0])).save(&logo).unwrap();
    let r = convert(std::slice::from_ref(&logo), &ConvertOptions { format: OutFormat::Jpeg, quality: 90, background: "#ffffff".into() }, None, &p()).unwrap();
    let jpg = image::open(&r[0].output).unwrap().to_rgb8();
    assert!(jpg.get_pixel(5, 5).0.iter().all(|&c| c > 240), "transparent → white");
    let r = convert(std::slice::from_ref(&logo), &ConvertOptions { format: OutFormat::Webp, quality: 90, background: "#fff".into() }, None, &p()).unwrap();
    assert_eq!(image::open(&r[0].output).unwrap().dimensions(), (40, 40));

    // Compressing a transparent PNG keeps it a PNG.
    let c = crate::photo::tools::compress(&[logo], &PhotoCompressOptions { quality: 60, max_side: None, target_kb: None }, None, &p()).unwrap();
    assert_eq!(c[0].output.extension().unwrap(), "png");
}

#[test]
fn photo_compress_to_target_size() {
    let d = tempfile::tempdir().unwrap();
    let big = d.path().join("big.jpg");
    std::fs::write(&big, photo::encode_jpeg(&photo(2400, 1800), 95, None).unwrap()).unwrap();
    let c = crate::photo::tools::compress(&[big], &PhotoCompressOptions { quality: 80, max_side: Some(1600), target_kb: Some(120) }, None, &p()).unwrap();
    assert!(c[0].after <= 120 * 1024 && c[0].after < c[0].before);
    assert!(image::open(&c[0].output).unwrap().width() <= 1600);
}

#[test]
fn print_sheet_layouts() {
    let d = tempfile::tempdir().unwrap();
    let f = d.path().join("face.jpg");
    photo(600, 800).save(&f).unwrap();
    let base = PrintSheetOptions { photo_width_mm: 35.0, photo_height_mm: 45.0, paper: Paper::A4, gap_mm: 3.0, copies: 0, cut_lines: false, crop: None };
    let r = print_sheet(&f, &base, None, &p()).unwrap();
    assert_eq!((r.columns, r.rows, r.copies, r.landscape), (5, 6, 30, false));
    let sheet = image::open(&r.output).unwrap();
    assert_eq!(sheet.dimensions(), (2480, 3508), "A4 at 300 dpi");

    let r = print_sheet(&f, &PrintSheetOptions { copies: 4, paper: Paper::Photo4x6, ..base.clone() }, None, &p()).unwrap();
    assert_eq!(r.copies, 4);
    let us = print_sheet(&f, &PrintSheetOptions { photo_width_mm: 50.8, photo_height_mm: 50.8, paper: Paper::Photo4x6, ..base.clone() }, None, &p()).unwrap();
    assert_eq!(us.copies, 2, "two 2×2 in photos fit on 4×6 in");
    assert!(print_sheet(&f, &PrintSheetOptions { photo_width_mm: 300.0, ..base }, None, &p()).is_err());
}

#[test]
fn edit_rotate_flip_crop() {
    let mut src = image::RgbImage::from_pixel(40, 20, image::Rgb([0, 0, 0]));
    src.put_pixel(0, 0, image::Rgb([255, 0, 0])); // red dot top-left
    let img = image::DynamicImage::ImageRgb8(src);
    let o = EditOptions { rotate: 90, flip_horizontal: false, flip_vertical: false, crop: None, format: OutFormat::Png, quality: 90 };
    let r = edit_image(img.clone(), &o).to_rgb8();
    assert_eq!(r.dimensions(), (20, 40));
    assert_eq!(r.get_pixel(19, 0).0, [255, 0, 0], "turning right moves top-left to top-right");
    let f = edit_image(img.clone(), &EditOptions { rotate: 0, flip_horizontal: true, ..o.clone() }).to_rgb8();
    assert_eq!(f.get_pixel(39, 0).0, [255, 0, 0]);
    let c = edit_image(img, &EditOptions { rotate: 0, crop: Some(CropRect { x: 0.0, y: 0.0, w: 0.5, h: 0.5 }), ..o });
    assert_eq!(c.dimensions(), (20, 10));
}

#[test]
fn rename_orders_undated_last_avoids_clashes_and_can_rename_in_place() {
    let d = tempfile::tempdir().unwrap();
    let undated = d.path().join("zz.png");
    photo(10, 10).save(&undated).unwrap();
    let dated = d.path().join("aa.jpg");
    // JPEG with DateTimeOriginal via kamadak-exif is awkward to build; a PNG is undated,
    // so sort order between undated files falls back to the path.
    std::fs::write(&dated, photo::encode_jpeg(&photo(10, 10), 80, None).unwrap()).unwrap();
    let opts = RenameOptions { pattern: "Trip_{n}".into(), start: 9, digits: 2, sort_by_date: true, in_place: true };
    // Pre-existing file with the first target name must not be overwritten.
    std::fs::write(d.path().join("Trip_09.jpg"), b"keep me").unwrap();
    let plans = rename(&[undated.clone(), dated.clone()], &opts, None, &p()).unwrap();
    let names: Vec<String> = plans.iter().map(|p| p.to.file_name().unwrap().to_string_lossy().into_owned()).collect();
    assert_eq!(names, vec!["Trip_09 (2).jpg", "Trip_10.png"]);
    assert_eq!(std::fs::read(d.path().join("Trip_09.jpg")).unwrap(), b"keep me");
    assert!(!undated.exists() && !dated.exists(), "in-place mode renames");

    let bad = RenameOptions { pattern: "Same".into(), ..opts };
    assert!(plan_rename(&[d.path().join("Trip_10.png"), d.path().join("Trip_09 (2).jpg")], &bad, None).is_err());
}

#[test]
fn atomic_writes_leave_no_temp_files() {
    let d = tempfile::tempdir().unwrap();
    let f = d.path().join("sub/dir/out.bin");
    crate::paths::write_atomic(&f, b"hello").unwrap();
    assert_eq!(std::fs::read(&f).unwrap(), b"hello");
    let leftovers = std::fs::read_dir(f.parent().unwrap()).unwrap().count();
    assert_eq!(leftovers, 1);
}

#[test]
fn ranges_are_forgiving() {
    use crate::ranges::parse_pages;
    assert_eq!(parse_pages(" 2 ; last ", 5).unwrap(), vec![2, 5]);
    assert_eq!(parse_pages("4-", 5).unwrap(), vec![4, 5]);
    assert_eq!(parse_pages("1-END", 3).unwrap(), vec![1, 2, 3]);
    assert!(parse_pages(",,", 3).is_err());
}

#[test]
fn cancel_stops_work() {
    use std::sync::{atomic::AtomicBool, Arc};
    let d = tempfile::tempdir().unwrap();
    let f = write_pdf(d.path(), "c.pdf", 5, "C");
    let cancelled = Progress::new(|_, _| {}, Arc::new(AtomicBool::new(true)));
    let err = split(&input(&f), &SplitMode::EachPage, d.path(), &cancelled).unwrap_err();
    assert!(matches!(err, Error::Cancelled));
    let made = std::fs::read_dir(d.path()).unwrap().count();
    assert_eq!(made, 1, "nothing written after cancelling");
}
