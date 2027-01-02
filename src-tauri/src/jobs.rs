//! Background job runner: every tool run is a job with progress events and a Cancel button.

use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};

use fjub_core::{Error, Progress};
use serde::Serialize;
use serde_json::Value;
use tauri::{AppHandle, Emitter, Manager};

use crate::history::{self, HistoryEntry};
use crate::tools::{self, Outcome};
use crate::video;

#[derive(Default)]
pub struct Jobs {
    next: AtomicU64,
    running: Mutex<HashMap<u64, Arc<AtomicBool>>>,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct ProgressEvent {
    id: u64,
    fraction: f32,
    message: String,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct DoneEvent {
    id: u64,
    ok: bool,
    cancelled: bool,
    outcome: Option<Outcome>,
    error: Option<String>,
    /// Set when the PDF needs a password (so the UI can ask for one).
    needs_password: bool,
}

#[tauri::command]
pub fn run_tool(app: AppHandle, jobs: tauri::State<'_, Jobs>, tool: String, params: Value) -> u64 {
    let id = jobs.next.fetch_add(1, Ordering::Relaxed) + 1;
    let cancel = Arc::new(AtomicBool::new(false));
    jobs.running.lock().unwrap().insert(id, cancel.clone());
    let profile = params.get("profile").and_then(Value::as_str).unwrap_or("").to_string();
    let emitter = app.clone();
    let progress = Progress::new(
        move |fraction, message| {
            let _ = emitter.emit("job://progress", ProgressEvent { id, fraction, message: message.to_string() });
        },
        cancel,
    );
    tauri::async_runtime::spawn_blocking(move || {
        let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
            if tool.starts_with("video.") { video::run(&app, &tool, &params, &progress) } else { tools::run(&tool, &params, &progress) }
        }))
            .unwrap_or_else(|_| Err(Error::invalid("Something went wrong while processing this file")));
        let event = match result {
            Ok(outcome) => {
                // Looking and listening don't make anything, so they aren't listed in "Recent".
                if !outcome.summary.is_empty() {
                    let entry = HistoryEntry::new(&tool, &outcome, &profile);
                    let _ = history::append(&app, entry);
                    let _ = app.emit("history://changed", ());
                }
                DoneEvent { id, ok: true, cancelled: false, outcome: Some(outcome), error: None, needs_password: false }
            }
            Err(e) => DoneEvent {
                id,
                ok: false,
                cancelled: matches!(e, Error::Cancelled),
                outcome: None,
                needs_password: matches!(e, Error::PasswordRequired | Error::WrongPassword),
                error: Some(e.to_string()),
            },
        };
        app.state::<Jobs>().running.lock().unwrap().remove(&id);
        let _ = app.emit("job://done", event);
    });
    id
}

#[tauri::command]
pub fn cancel_job(jobs: tauri::State<'_, Jobs>, id: u64) {
    if let Some(flag) = jobs.running.lock().unwrap().get(&id) {
        flag.store(true, Ordering::Relaxed);
    }
}
