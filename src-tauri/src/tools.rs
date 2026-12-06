//! Maps a tool id + JSON parameters from the UI onto the processing engine.

use std::path::{Path, PathBuf};

use fjub_core::pdf::assemble::PageRef;
use fjub_core::pdf::ops::{PdfInput, SplitMode};
use fjub_core::pdf::{self, compress, from_images, ops, security, stamp};
use fjub_core::photo::{resize, tools as ptools};
use fjub_core::{paths, Error, Progress};
type Result<T> = std::result::Result<T, Error>;
use serde::de::DeserializeOwned;
use serde::Serialize;
use serde_json::Value;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Outcome {
    /// One-line human summary, e.g. "Merged 3 PDFs into Tax_2026 (merged).pdf".
    pub summary: String,
    pub outputs: Vec<PathBuf>,
    pub before: u64,
    pub after: u64,
    /// Tool-specific extra info (per-file results, warnings…).
    pub details: Value,
}

fn get<T: DeserializeOwned>(params: &Value, key: &str) -> Result<T> {
    let v = params.get(key).cloned().unwrap_or(Value::Null);
    serde_json::from_value(v).map_err(|e| Error::invalid(format!("Bad setting \"{key}\": {e}")))
}

fn opt<T: DeserializeOwned>(params: &Value, key: &str) -> Option<T> {
    params.get(key).filter(|v| !v.is_null()).and_then(|v| serde_json::from_value(v.clone()).ok())
}

/// Output folder: the user's chosen folder, else next to the input (or next to the
/// original iPhone photo when the input is a converted copy).
fn out_dir(params: &Value, input: &Path) -> PathBuf {
    if let Some(dir) = opt::<String>(params, "outDir").filter(|s| !s.trim().is_empty()) {
        return PathBuf::from(dir);
    }
    if let Some(dir) = params.get("originalDirs").and_then(|m| m.get(input.to_string_lossy().as_ref())).and_then(Value::as_str) {
        return PathBuf::from(dir);
    }
    input.parent().map(Path::to_path_buf).unwrap_or_else(|| PathBuf::from("."))
}

/// Group inputs by output folder, keeping their order within each group.
fn by_out_dir(params: &Value, inputs: &[PathBuf]) -> Vec<(PathBuf, Vec<PathBuf>)> {
    let mut groups: Vec<(PathBuf, Vec<PathBuf>)> = Vec::new();
    for input in inputs {
        let dir = out_dir(params, input);
        match groups.iter_mut().find(|(d, _)| *d == dir) {
            Some((_, list)) => list.push(input.clone()),
            None => groups.push((dir, vec![input.clone()])),
        }
    }
    groups
}

/// Run a batch photo tool once per output folder.
fn per_dir<T>(params: &Value, inputs: &[PathBuf], mut f: impl FnMut(&[PathBuf], &Path) -> Result<Vec<T>>) -> Result<Vec<T>> {
    let mut all = Vec::new();
    for (dir, group) in by_out_dir(params, inputs) {
        all.extend(f(&group, &dir)?);
    }
    Ok(all)
}

/// The file the user actually picked: for a converted iPhone photo, the original HEIC.
fn original(params: &Value, p: &Path) -> PathBuf {
    params.get("originals").and_then(|m| m.get(p.to_string_lossy().as_ref())).and_then(Value::as_str).map(PathBuf::from).unwrap_or_else(|| p.to_path_buf())
}

fn originals(params: &Value, paths: &[PathBuf]) -> Vec<PathBuf> {
    paths.iter().map(|p| original(params, p)).collect()
}

fn name(p: &Path) -> String {
    p.file_name().map(|s| s.to_string_lossy().into_owned()).unwrap_or_default()
}

fn plural(n: usize, one: &str, many: &str) -> String {
    if n == 1 { format!("1 {one}") } else { format!("{n} {many}") }
}

fn sizes(paths: &[PathBuf]) -> u64 {
    paths.iter().map(|p| paths::file_size(p)).sum()
}

fn pdf_inputs(params: &Value) -> Result<Vec<PdfInput>> {
    let inputs: Vec<PdfInput> = get(params, "inputs")?;
    if inputs.is_empty() {
        return Err(Error::invalid("Add a PDF first"));
    }
    Ok(inputs)
}

fn photo_inputs(params: &Value) -> Result<Vec<PathBuf>> {
    let inputs: Vec<PathBuf> = get(params, "inputs")?;
    if inputs.is_empty() {
        return Err(Error::invalid("Add a photo first"));
    }
    Ok(inputs)
}

/// Run `f` for each PDF input, collecting outputs (used by one-in/one-out PDF tools).
fn each_pdf(
    params: &Value,
    tag: &str,
    progress: &Progress,
    verb: &str,
    mut f: impl FnMut(&PdfInput, &Path, &Progress) -> Result<()>,
) -> Result<Outcome> {
    let inputs = pdf_inputs(params)?;
    let mut outputs = Vec::new();
    for (i, input) in inputs.iter().enumerate() {
        let out = paths::unique_output(&out_dir(params, &input.path), &paths::stem(&input.path), tag, "pdf");
        let n = inputs.len();
        let sub = Progress::new(
            {
                let progress = progress.clone();
                move |frac, msg| {
                    let _ = progress.step((i as f32 + frac) / n as f32, msg);
                }
            },
            std::sync::Arc::new(std::sync::atomic::AtomicBool::new(false)),
        );
        progress.item(i, n, &format!("{verb} {}", name(&input.path)))?;
        f(input, &out, &sub)?;
        outputs.push(out);
    }
    let before = sizes(&inputs.iter().map(|i| i.path.clone()).collect::<Vec<_>>());
    let after = sizes(&outputs);
    let summary = if outputs.len() == 1 {
        format!("{verb} {} → {}", name(&inputs[0].path), name(&outputs[0]))
    } else {
        format!("{verb} {}", plural(outputs.len(), "PDF", "PDFs"))
    };
    Ok(Outcome { summary, outputs, before, after, details: Value::Null })
}

pub fn run(tool: &str, params: &Value, progress: &Progress) -> Result<Outcome> {
    match tool {
        // ------------------------------------------------------------------ PDF
        "pdf.merge" => {
            let inputs = pdf_inputs(params)?;
            let bookmarks = opt::<bool>(params, "bookmarks").unwrap_or(true);
            let output = match opt::<String>(params, "output").filter(|s| !s.is_empty()) {
                Some(p) => PathBuf::from(p),
                None => {
                    let base = opt::<String>(params, "name")
                        .filter(|s| !s.trim().is_empty())
                        .map(|s| paths::sanitize_file_name(s.trim_end_matches(".pdf")))
                        .unwrap_or_else(|| paths::stem(&inputs[0].path));
                    let tag = if opt::<String>(params, "name").is_some_and(|s| !s.trim().is_empty()) { "" } else { "merged" };
                    paths::unique_output(&out_dir(params, &inputs[0].path), &base, tag, "pdf")
                }
            };
            ops::merge(&inputs, &output, bookmarks, progress)?;
            let before = sizes(&inputs.iter().map(|i| i.path.clone()).collect::<Vec<_>>());
            Ok(Outcome {
                summary: format!("Merged {} into {}", plural(inputs.len(), "PDF", "PDFs"), name(&output)),
                after: paths::file_size(&output),
                outputs: vec![output],
                before,
                details: Value::Null,
            })
        }
        "pdf.split" => {
            let input: PdfInput = get(params, "input")?;
            let mode: SplitMode = get(params, "mode")?;
            let dir = out_dir(params, &input.path);
            let outputs = ops::split(&input, &mode, &dir, progress)?;
            Ok(Outcome {
                summary: format!("Split {} into {}", name(&input.path), plural(outputs.len(), "file", "files")),
                before: paths::file_size(&input.path),
                after: sizes(&outputs),
                outputs,
                details: Value::Null,
            })
        }
        "pdf.organize" => {
            let input: PdfInput = get(params, "input")?;
            let pages: Vec<PageRef> = get(params, "pages")?;
            let out = paths::unique_output(&out_dir(params, &input.path), &paths::stem(&input.path), "organized", "pdf");
            ops::organize(&input, &pages, &out, progress)?;
            Ok(Outcome {
                summary: format!("Re-arranged {} ({} pages) → {}", name(&input.path), pages.len(), name(&out)),
                before: paths::file_size(&input.path),
                after: paths::file_size(&out),
                outputs: vec![out],
                details: Value::Null,
            })
        }
        "pdf.rotate" => {
            let pages: String = opt(params, "pages").unwrap_or_default();
            let degrees: i32 = opt(params, "degrees").unwrap_or(90);
            each_pdf(params, "rotated", progress, "Rotated", |input, out, p| ops::rotate(input, &pages, degrees, out, p).map(|_| ()))
        }
        "pdf.compress" => {
            let options: compress::CompressOptions = get(params, "options")?;
            let mut details = Vec::new();
            let o = each_pdf(params, "compressed", progress, "Compressed", |input, out, p| {
                let mut opts = options.clone();
                opts.password = input.password.clone();
                let r = compress::compress(&input.path, out, &opts, p)?;
                details.push(serde_json::to_value(&r).unwrap_or(Value::Null));
                Ok(())
            })?;
            let pct = (o.after * 100).checked_div(o.before).map_or(0, |r| 100 - r.min(100));
            Ok(Outcome {
                summary: format!("{} ({}% smaller)", o.summary, pct),
                details: Value::Array(details),
                ..o
            })
        }
        "pdf.fromImages" => {
            let inputs = photo_inputs(params)?;
            let options: from_images::ImagesToPdfOptions = get(params, "options")?;
            let base = opt::<String>(params, "name")
                .filter(|s| !s.trim().is_empty())
                .map(|s| paths::sanitize_file_name(s.trim_end_matches(".pdf")))
                .unwrap_or_else(|| paths::stem(&inputs[0]));
            let out = paths::unique_output(&out_dir(params, &inputs[0]), &base, "", "pdf");
            from_images::images_to_pdf(&inputs, &options, &out, progress)?;
            Ok(Outcome {
                summary: format!("Made {} from {}", name(&out), plural(inputs.len(), "photo", "photos")),
                before: sizes(&inputs),
                after: paths::file_size(&out),
                outputs: vec![out],
                details: Value::Null,
            })
        }
        "pdf.protect" => {
            let options: security::ProtectOptions = get(params, "options")?;
            each_pdf(params, "protected", progress, "Locked", |input, out, p| {
                let mut o = options.clone();
                o.current_password = input.password.clone();
                security::protect(&input.path, out, &o, p).map(|_| ())
            })
        }
        "pdf.unlock" => each_pdf(params, "unlocked", progress, "Unlocked", |input, out, p| {
            let pw = input.password.clone().unwrap_or_default();
            if pw.is_empty() {
                return Err(Error::PasswordRequired);
            }
            security::unlock(&input.path, &pw, out, p).map(|_| ())
        }),
        "pdf.watermark" => {
            let options: stamp::WatermarkOptions = get(params, "options")?;
            each_pdf(params, "watermarked", progress, "Watermarked", |input, out, p| {
                let mut o = options.clone();
                o.password = input.password.clone();
                stamp::watermark(&input.path, out, &o, p).map(|_| ())
            })
        }
        "pdf.pageNumbers" => {
            let options: stamp::PageNumberOptions = get(params, "options")?;
            each_pdf(params, "numbered", progress, "Numbered", |input, out, p| {
                let mut o = options.clone();
                o.password = input.password.clone();
                stamp::page_numbers(&input.path, out, &o, p).map(|_| ())
            })
        }
        "pdf.sign" => {
            let options: stamp::SignatureOptions = get(params, "options")?;
            each_pdf(params, "signed", progress, "Signed", |input, out, p| {
                let mut o = options.clone();
                o.password = input.password.clone();
                stamp::signature(&input.path, out, &o, p).map(|_| ())
            })
        }

        // ------------------------------------------------------------------ Photos
        "photo.resize" => {
            let inputs = photo_inputs(params)?;
            let options: resize::ResizeOptions = get(params, "options")?;
            let results = per_dir(params, &inputs, |group, dir| resize::resize_files(group, &options, Some(dir), progress))?;
            let outputs: Vec<PathBuf> = results.iter().map(|r| r.output.clone()).collect();
            let summary = match results.as_slice() {
                [one] => format!(
                    "Resized {} → {}×{} px, {} KB",
                    name(&original(params, &one.input)), one.width, one.height, (one.size_bytes + 512) / 1024
                ),
                many => format!("Resized {}", plural(many.len(), "photo", "photos")),
            };
            Ok(Outcome { summary, before: sizes(&originals(params, &inputs)), after: sizes(&outputs), outputs, details: serde_json::to_value(&results).unwrap_or_default() })
        }
        "photo.compress" | "photo.convert" | "photo.edit" | "photo.strip" => {
            let inputs = photo_inputs(params)?;
            let (results, verb) = match tool {
                "photo.compress" => {
                    let o: ptools::PhotoCompressOptions = get(params, "options")?;
                    (per_dir(params, &inputs, |g, d| ptools::compress(g, &o, Some(d), progress))?, "Compressed")
                }
                "photo.convert" => {
                    let o: ptools::ConvertOptions = get(params, "options")?;
                    (per_dir(params, &inputs, |g, d| ptools::convert(g, &o, Some(d), progress))?, "Converted")
                }
                "photo.edit" => {
                    let o: ptools::EditOptions = get(params, "options")?;
                    (per_dir(params, &inputs, |g, d| ptools::edit(g, &o, Some(d), progress))?, "Edited")
                }
                _ => (per_dir(params, &inputs, |g, d| ptools::strip_metadata(g, Some(d), progress))?, "Cleaned"),
            };
            let outputs: Vec<PathBuf> = results.iter().map(|r| r.output.clone()).collect();
            let summary = match results.as_slice() {
                [one] => format!("{verb} {} → {}", name(&original(params, &one.input)), name(&one.output)),
                many => format!("{verb} {}", plural(many.len(), "photo", "photos")),
            };
            Ok(Outcome { summary, before: sizes(&originals(params, &inputs)), after: sizes(&outputs), outputs, details: serde_json::to_value(&results).unwrap_or_default() })
        }
        "photo.printSheet" => {
            let input: PathBuf = get(params, "input")?;
            let options: ptools::PrintSheetOptions = get(params, "options")?;
            let dir = out_dir(params, &input);
            let r = ptools::print_sheet(&input, &options, Some(&dir), progress)?;
            Ok(Outcome {
                summary: format!("Print sheet with {} copies → {}", r.copies, name(&r.output)),
                before: paths::file_size(&input),
                after: paths::file_size(&r.output),
                outputs: vec![r.output.clone()],
                details: serde_json::to_value(&r).unwrap_or_default(),
            })
        }
        "photo.rename" => {
            let inputs = photo_inputs(params)?;
            let options: ptools::RenameOptions = get(params, "options")?;
            let dir = opt::<String>(params, "outDir").filter(|s| !s.is_empty()).map(PathBuf::from);
            let plans = ptools::rename(&inputs, &options, dir.as_deref(), progress)?;
            let outputs: Vec<PathBuf> = plans.iter().map(|p| p.to.clone()).collect();
            Ok(Outcome {
                summary: format!("{} {}", if options.in_place { "Renamed" } else { "Copied & renamed" }, plural(plans.len(), "file", "files")),
                before: 0,
                after: 0,
                outputs,
                details: serde_json::to_value(&plans).unwrap_or_default(),
            })
        }
        _ => Err(Error::invalid(format!("Unknown tool {tool}"))),
    }
}

/// Preview of a batch rename without touching files.
#[tauri::command]
pub fn preview_rename(inputs: Vec<PathBuf>, options: ptools::RenameOptions, out_dir: Option<String>) -> std::result::Result<Vec<ptools::RenamePlan>, String> {
    let dir = out_dir.filter(|s| !s.is_empty()).map(PathBuf::from);
    ptools::plan_rename(&inputs, &options, dir.as_deref()).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn pdf_info(path: PathBuf, password: Option<String>) -> std::result::Result<pdf::PdfInfo, String> {
    tauri::async_runtime::spawn_blocking(move || pdf::info(&path, password.as_deref()))
        .await
        .map_err(|e| e.to_string())?
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn photo_info(path: PathBuf) -> std::result::Result<fjub_core::photo::PhotoInfo, String> {
    tauri::async_runtime::spawn_blocking(move || fjub_core::photo::info(&path))
        .await
        .map_err(|e| e.to_string())?
        .map_err(|e| e.to_string())
}

/// A small JPEG preview for formats the window can't display itself (e.g. TIFF).
#[tauri::command]
pub async fn thumbnail(path: PathBuf, max: Option<u32>) -> std::result::Result<tauri::ipc::Response, String> {
    let bytes = tauri::async_runtime::spawn_blocking(move || ptools::thumbnail_jpeg(&path, max.unwrap_or(400)))
        .await
        .map_err(|e| e.to_string())?
        .map_err(|e| e.to_string())?;
    Ok(tauri::ipc::Response::new(bytes))
}
