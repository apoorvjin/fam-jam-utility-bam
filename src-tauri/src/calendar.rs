//! The family calendar: stored in calendar.json, imported from and exported to .ics
//! files. Imports and exports are merges (updates), never duplicates or blind overwrites.

use std::path::{Path, PathBuf};
use std::sync::Mutex;

use fjub_core::calendar::{self, time, Calendar, Event, ExportReport, ImportReport};
use serde::Serialize;
use serde_json::Value;
use tauri::{AppHandle, Emitter};

use crate::history::{self, HistoryEntry};
use crate::tools::Outcome;

static LOCK: Mutex<()> = Mutex::new(());
const MAX_FILE: u64 = 25 * 1024 * 1024;

fn file(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(history::data_dir(app)?.join("calendar.json"))
}

/// Snapshot taken before the last import, for "Undo".
fn backup(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(history::data_dir(app)?.join("calendar.before-import.json"))
}

fn load(app: &AppHandle) -> Result<Calendar, String> {
    Ok(history::read_json(&file(app)?))
}

fn store(app: &AppHandle, cal: &Calendar) -> Result<(), String> {
    history::write_json(&file(app)?, cal)
}

fn name(p: &Path) -> String {
    p.file_name().map(|s| s.to_string_lossy().into_owned()).unwrap_or_default()
}

fn log(app: &AppHandle, tool: &str, summary: &str, path: &Path, profile: &str) {
    let outcome = Outcome { summary: summary.to_string(), outputs: vec![path.to_path_buf()], before: 0, after: 0, details: Value::Null };
    let _ = history::append(app, HistoryEntry::new(tool, &outcome, profile));
    let _ = app.emit("history://changed", ());
}

fn counts(parts: &[(usize, &str)]) -> String {
    let list: Vec<String> = parts.iter().filter(|(n, _)| *n > 0).map(|(n, w)| format!("{n} {w}")).collect();
    list.join(", ")
}

fn read_text(path: &Path) -> Result<String, String> {
    let size = std::fs::metadata(path).map_err(|e| format!("Could not open {}: {e}", name(path)))?.len();
    if size > MAX_FILE {
        return Err(format!("{} is too big to be a calendar file.", name(path)));
    }
    let bytes = std::fs::read(path).map_err(|e| format!("Could not open {}: {e}", name(path)))?;
    Ok(String::from_utf8_lossy(&bytes).into_owned())
}

#[tauri::command]
pub fn cal_load(app: AppHandle) -> Result<Vec<Event>, String> {
    let _g = LOCK.lock().unwrap();
    Ok(load(&app)?.events)
}

/// Add or change one event. Returns every event.
#[tauri::command]
pub fn cal_save(app: AppHandle, event: Event) -> Result<Vec<Event>, String> {
    let _g = LOCK.lock().unwrap();
    let mut cal = load(&app)?;
    cal.save(event, time::now_ms());
    store(&app, &cal)?;
    let _ = std::fs::remove_file(backup(&app)?); // undo would now lose this edit
    Ok(cal.events)
}

#[tauri::command]
pub fn cal_delete(app: AppHandle, key: String) -> Result<Vec<Event>, String> {
    let _g = LOCK.lock().unwrap();
    let mut cal = load(&app)?;
    cal.delete(&key, time::now_ms());
    store(&app, &cal)?;
    let _ = std::fs::remove_file(backup(&app)?);
    Ok(cal.events)
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportResult {
    report: ImportReport,
    summary: String,
    events: Vec<Event>,
    can_undo: bool,
}

/// Merge a .ics file into the calendar. `member`: who new events belong to.
#[tauri::command]
pub fn cal_import(app: AppHandle, path: PathBuf, member: Option<String>, profile: Option<String>) -> Result<ImportResult, String> {
    let _g = LOCK.lock().unwrap();
    let text = read_text(&path)?;
    let mut cal = load(&app)?;
    let before = cal.clone();
    let report = calendar::import(&mut cal, &text, member.as_deref().filter(|m| !m.is_empty()), &time::Zone::system(), time::now_ms()).map_err(|e| e.to_string())?;
    let changed = report.added + report.updated > 0;
    if changed {
        history::write_json(&backup(&app)?, &before)?;
        store(&app, &cal)?;
    }
    let detail = counts(&[
        (report.added, "added"),
        (report.updated, "updated"),
        (report.unchanged, "unchanged"),
        (report.kept_yours, "kept your newer edits"),
        (report.still_deleted, "still deleted"),
    ]);
    let summary = if report.in_file == 0 {
        format!("{} has no events", name(&path))
    } else if changed {
        format!("Imported {}: {detail}", name(&path))
    } else {
        format!("{} is already up to date ({detail})", name(&path))
    };
    log(&app, "calendar.import", &summary, &path, profile.as_deref().unwrap_or(""));
    Ok(ImportResult { report, summary, events: cal.events, can_undo: changed })
}

/// Put the calendar back as it was before the last import.
#[tauri::command]
pub fn cal_undo_import(app: AppHandle) -> Result<Vec<Event>, String> {
    let _g = LOCK.lock().unwrap();
    let b = backup(&app)?;
    if !b.exists() {
        return Err("There is no import to undo.".into());
    }
    let cal: Calendar = history::read_json(&b);
    store(&app, &cal)?;
    let _ = std::fs::remove_file(&b);
    Ok(cal.events)
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportResult {
    report: ExportReport,
    summary: String,
    path: PathBuf,
}

/// Bring a .ics file up to date with the calendar (creating it if needed).
/// `member`: only that person's events. `name`: calendar name for a new file.
#[tauri::command]
pub fn cal_export(app: AppHandle, path: PathBuf, member: Option<String>, name: Option<String>, profile: Option<String>) -> Result<ExportResult, String> {
    let _g = LOCK.lock().unwrap();
    let cal = load(&app)?;
    let mut path = path;
    if path.extension().is_none() {
        path.set_extension("ics");
    }
    let existing = if path.exists() { Some(read_text(&path)?) } else { None };
    let new_file = existing.is_none();
    let member = member.filter(|m| !m.is_empty());
    let cal_name = name.unwrap_or_else(|| member.clone().map(|m| format!("{m}'s calendar")).unwrap_or_else(|| "Family calendar".into()));
    let (text, report) = calendar::export(&cal, existing.as_deref(), member.as_deref(), &cal_name, &time::Zone::system(), time::now_ms()).map_err(|e| e.to_string())?;
    let changed = new_file || report.added + report.updated + report.removed > 0;
    if changed {
        fjub_core::paths::write_atomic(&path, text.as_bytes()).map_err(|e| e.to_string())?;
    }
    let summary = if new_file {
        format!("Saved {} events to {}", report.total, self::name(&path))
    } else {
        let detail = counts(&[
            (report.added, "added"),
            (report.updated, "updated"),
            (report.removed, "removed"),
            (report.unchanged, "unchanged"),
            (report.kept_in_file + report.newer_in_file, "kept from the file"),
        ]);
        if changed {
            format!("Updated {}: {detail}", self::name(&path))
        } else {
            format!("{} is already up to date ({detail})", self::name(&path))
        }
    };
    log(&app, "calendar.export", &summary, &path, profile.as_deref().unwrap_or(""));
    Ok(ExportResult { report, summary, path })
}
