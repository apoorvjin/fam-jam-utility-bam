//! Video Create: connects the window to the video engine.

use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;

use fjub_core::video::scan::{Kind, Media};
use fjub_core::video::{beats, moments, preview, render, scan, sound, Engine};
use fjub_core::{paths, Error, Progress};
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tauri::{AppHandle, Manager};

use crate::tools::Outcome;

type Result<T> = std::result::Result<T, Error>;

fn cache(app: &AppHandle) -> Result<PathBuf> {
    let dir = app.path().app_cache_dir().map_err(|e| Error::invalid(e.to_string()))?.join("video");
    std::fs::create_dir_all(&dir).map_err(|e| Error::io(&dir, e))?;
    Ok(dir)
}

fn engine() -> Result<Engine> {
    // Installers put the engine next to the app itself.
    let here = std::env::current_exe().ok();
    Engine::find(here.as_deref().and_then(Path::parent))
}

/// Forget preview pictures not used for three weeks.
pub fn tidy(app: &AppHandle) {
    if let Ok(dir) = cache(app) {
        std::thread::spawn(move || {
            for d in [dir.clone(), dir.join("marks"), dir.join("photos"), dir.join("titles")] {
                preview::tidy(&d, 21);
            }
        });
    }
}

fn get<T: DeserializeOwned>(params: &Value, key: &str) -> Result<T> {
    serde_json::from_value(params.get(key).cloned().unwrap_or(Value::Null)).map_err(|e| Error::invalid(format!("Bad setting \"{key}\": {e}")))
}

fn quiet(details: Value) -> Outcome {
    Outcome { summary: String::new(), outputs: vec![], before: 0, after: 0, details }
}

/// What a file offers, and its size (not known before for iPhone photos).
#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Marked {
    moments: Vec<moments::Moment>,
    width: u32,
    height: u32,
}

fn mark(engine: &Engine, m: &Media, dir: &Path, progress: &Progress) -> Result<Marked> {
    let kept = dir.join("marks").join(format!("{}.json", preview::key(&m.path, &format!("marks {}", moments::VERSION))));
    if let Some(r) = std::fs::read(&kept).ok().and_then(|b| serde_json::from_slice(&b).ok()) {
        return Ok(r);
    }
    let r = match m.kind {
        Kind::Photo => {
            let (one, (width, height)) = moments::photo_moment(&m.path)?;
            Marked { moments: vec![one], width, height }
        }
        Kind::Video => Marked { moments: moments::video_moments(engine, m, dir, progress)?, width: m.width, height: m.height },
    };
    paths::write_atomic(&kept, &serde_json::to_vec(&r).unwrap_or_default())?;
    Ok(r)
}

/// Mark several files, a few at a time. A file that can't be read gives `null`.
fn mark_all(engine: &Engine, list: &[Media], dir: &Path, progress: &Progress) -> Result<Vec<Option<Marked>>> {
    let cores = std::thread::available_parallelism().map_or(4, |n| n.get());
    let next = AtomicUsize::new(0);
    let done = AtomicUsize::new(0);
    let out = Mutex::new((0..list.len()).map(|_| None).collect::<Vec<Option<Marked>>>());
    std::thread::scope(|s| {
        for _ in 0..(cores / 2).clamp(1, 4) {
            s.spawn(|| loop {
                let i = next.fetch_add(1, Ordering::Relaxed);
                let Some(m) = list.get(i) else { break };
                // Long videos move the bar too, and stop at once on Cancel.
                let (base, n) = (done.load(Ordering::Relaxed), list.len());
                let inner = progress.part(base as f32 / n as f32, (base + 1) as f32 / n as f32);
                if inner.step(0.0, "Choosing the best moments…").is_err() {
                    break;
                }
                let r = mark(engine, m, dir, &inner).ok();
                out.lock().unwrap()[i] = r;
                done.fetch_add(1, Ordering::Relaxed);
            });
        }
    });
    progress.step(1.0, "Choosing the best moments…")?;
    Ok(out.into_inner().unwrap())
}

pub fn run(app: &AppHandle, tool: &str, params: &Value, progress: &Progress) -> Result<Outcome> {
    let engine = engine()?;
    let dir = cache(app)?;
    match tool {
        "video.scan" => {
            let list: Vec<PathBuf> = get(params, "paths")?;
            let days: Option<(String, String)> = get(params, "days")?;
            Ok(quiet(json!(scan::scan(&engine, &list, days, progress)?)))
        }
        "video.moments" => {
            let list: Vec<Media> = get(params, "media")?;
            Ok(quiet(json!(mark_all(&engine, &list, &dir, progress)?)))
        }
        "video.listen" => {
            let path: PathBuf = get(params, "path")?;
            Ok(quiet(json!(beats::listen(&engine, &path, progress)?)))
        }
        "video.sound" => {
            let s: sound::Sound = get(params, "sound")?;
            let total: f64 = get(params, "total")?;
            let out = dir.join("preview-sound").join(format!("{}.wav", preview::key(Path::new("mix"), &format!("{total:.3} {}", json!(s)))));
            if !out.exists() {
                preview::tidy(&dir.join("preview-sound"), 1);
                sound::write_wav(&sound::mix(&engine, &s, total.clamp(0.1, 900.0), progress)?, &out)?;
            }
            Ok(quiet(json!(out)))
        }
        "video.make" => {
            let plan: render::Plan = get(params, "plan")?;
            let output: PathBuf = get(params, "output")?;
            let title: String = get(params, "title")?;
            render::render(&engine, &plan, &output, &dir.join("work"), progress)?;
            let after = paths::file_size(&output);
            let seconds = (plan.frames.len() as f64 / plan.fps).round() as u32;
            Ok(Outcome { summary: format!("Made the video “{title}” ({seconds} seconds)"), outputs: vec![output], before: 0, after, details: Value::Null })
        }
        _ => Err(Error::invalid(format!("Unknown tool {tool}"))),
    }
}

async fn off_main<T: Send + 'static>(f: impl FnOnce() -> Result<T> + Send + 'static) -> std::result::Result<T, String> {
    tauri::async_runtime::spawn_blocking(f).await.map_err(|e| e.to_string())?.map_err(|e| e.to_string())
}

/// Is the video engine there? An error says what to do.
#[tauri::command]
pub async fn video_ready() -> std::result::Result<(), String> {
    off_main(|| engine()?.h264().map(|_| ())).await
}

#[tauri::command]
pub async fn video_still(app: AppHandle, media: Media, at: f64, short: u32) -> std::result::Result<PathBuf, String> {
    off_main(move || preview::still(&engine()?, &media, at, short.clamp(64, 1600), &cache(&app)?)).await
}

#[tauri::command]
pub async fn video_strip(app: AppHandle, media: Media, start: f64, length: f64, fps: f64, short: u32) -> std::result::Result<Vec<PathBuf>, String> {
    off_main(move || preview::strip(&engine()?, &media, start.max(0.0), length.clamp(0.05, 120.0), fps.clamp(0.1, 30.0), short.clamp(64, 1080), &cache(&app)?)).await
}

#[derive(Serialize)]
pub struct JpegCopy {
    path: PathBuf,
    /// False when the window has to do the converting (everywhere but on a Mac).
    ready: bool,
}

/// Where the JPEG copy of an iPhone photo is kept. A Mac can make it itself, and quickly.
#[tauri::command]
pub async fn video_jpeg(app: AppHandle, path: PathBuf) -> std::result::Result<JpegCopy, String> {
    off_main(move || {
        let dir = cache(&app)?.join("photos");
        std::fs::create_dir_all(&dir).map_err(|e| Error::io(&dir, e))?;
        let out = dir.join(format!("{}.jpg", preview::key(&path, "jpeg")));
        if !out.exists() && cfg!(target_os = "macos") {
            let part = out.with_extension("part.jpg");
            let made = std::process::Command::new("/usr/bin/sips").args(["-s", "format", "jpeg", "-s", "formatOptions", "90", "-Z", "3000"]).arg(&path).arg("--out").arg(&part).output();
            if made.is_ok_and(|o| o.status.success()) && part.exists() {
                std::fs::rename(&part, &out).map_err(|e| Error::io(&out, e))?;
            }
        }
        Ok(JpegCopy { ready: out.exists(), path: out })
    })
    .await
}

/// A place for a title's picture, named after what it shows.
#[tauri::command]
pub fn video_title_path(app: AppHandle, name: String) -> std::result::Result<PathBuf, String> {
    Ok(cache(&app).map_err(|e| e.to_string())?.join("titles").join(format!("{}.png", preview::key(Path::new("title"), &name))))
}

/// The computer's Pictures folder, to look in first.
#[tauri::command]
pub fn pictures_folder(app: AppHandle) -> Option<PathBuf> {
    app.path().picture_dir().ok().filter(|p| p.is_dir())
}
