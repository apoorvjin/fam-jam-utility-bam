//! The family calendar: stored in calendar.json, imported from and exported to .ics
//! files. Imports and exports are merges (updates), never duplicates or blind overwrites.

use std::path::{Path, PathBuf};
use std::sync::Mutex;

use fjub_core::calendar::{self, contacts, ics, time, Calendar, Event, ExportReport, ImportReport, Source, SyncReport};
use serde::Serialize;
use serde_json::Value;
use tauri::{AppHandle, Emitter};

use crate::feed::{self, Fetched};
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

fn read_only_message(cal: &Calendar, key: &str) -> String {
    let source = cal.events.iter().find(|e| e.key() == key).and_then(|e| cal.sources.iter().find(|s| s.id == e.source));
    match source.map(|s| (s.kind.as_str(), s.name.as_str())) {
        Some(("bills", _)) => "This comes from your Bills & renewals list. Change it there.".into(),
        Some((_, name)) => format!("This event comes from “{name}” and can't be changed here. Remove the subscription to get rid of it."),
        None => "This event is kept up to date from somewhere else and can't be changed here.".into(),
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct State {
    events: Vec<Event>,
    sources: Vec<Source>,
}

fn state(cal: Calendar) -> State {
    State { events: cal.events, sources: cal.sources }
}

/// Everything the calendar screen shows: events and the sources that feed it.
#[tauri::command]
pub fn cal_state(app: AppHandle) -> Result<State, String> {
    let _g = LOCK.lock().unwrap();
    Ok(state(load(&app)?))
}

#[tauri::command]
pub fn cal_load(app: AppHandle) -> Result<Vec<Event>, String> {
    let _g = LOCK.lock().unwrap();
    Ok(load(&app)?.events)
}

/// Add or change one event. Returns every event.
#[tauri::command]
pub fn cal_save(app: AppHandle, mut event: Event) -> Result<Vec<Event>, String> {
    let _g = LOCK.lock().unwrap();
    let mut cal = load(&app)?;
    if cal.is_read_only(&event.key()) {
        return Err(read_only_message(&cal, &event.key()));
    }
    event.source = String::new();
    event.alarms.sort_unstable_by(|a, b| b.cmp(a));
    event.alarms.dedup();
    cal.save(event, time::now_ms());
    store(&app, &cal)?;
    let _ = std::fs::remove_file(backup(&app)?); // undo would now lose this edit
    Ok(cal.events)
}

#[tauri::command]
pub fn cal_delete(app: AppHandle, key: String) -> Result<Vec<Event>, String> {
    let _g = LOCK.lock().unwrap();
    let mut cal = load(&app)?;
    if cal.is_read_only(&key) {
        return Err(read_only_message(&cal, &key));
    }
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
pub fn cal_export(
    app: AppHandle,
    path: PathBuf,
    member: Option<String>,
    name: Option<String>,
    profile: Option<String>,
    include_bills: Option<bool>,
    include_subscribed: Option<bool>,
) -> Result<ExportResult, String> {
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
    let sources: Vec<String> = cal
        .sources
        .iter()
        .filter(|s| if s.kind == "bills" { include_bills.unwrap_or(false) } else { include_subscribed.unwrap_or(false) })
        .map(|s| s.id.clone())
        .collect();
    let (text, report) = calendar::export_with(&cal, existing.as_deref(), member.as_deref(), &sources, &cal_name, &time::Zone::system(), time::now_ms()).map_err(|e| e.to_string())?;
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

/// Birthdays and anniversaries from a contacts file (.vcf or .csv), as an update.
/// `alarms`: reminders for the new events.
#[tauri::command]
pub fn cal_import_people(app: AppHandle, path: PathBuf, member: Option<String>, alarms: Vec<i32>, profile: Option<String>) -> Result<ImportResult, String> {
    let _g = LOCK.lock().unwrap();
    let text = read_text(&path)?;
    let csv = path.extension().is_some_and(|e| e.eq_ignore_ascii_case("csv"));
    let mut cal = load(&app)?;
    let before = cal.clone();
    let report = contacts::import(&mut cal, &text, csv, &alarms, member.as_deref().filter(|m| !m.is_empty()), time::now_ms()).map_err(|e| e.to_string())?;
    let changed = report.added + report.updated > 0;
    if changed {
        history::write_json(&backup(&app)?, &before)?;
        store(&app, &cal)?;
    }
    let detail = counts(&[(report.added, "added"), (report.updated, "updated"), (report.unchanged, "unchanged"), (report.still_deleted, "still deleted")]);
    let summary = if report.in_file == 0 {
        format!("No birthdays or anniversaries found in {} ({} contacts looked at)", name(&path), report.scanned)
    } else if changed {
        format!("Imported birthdays from {}: {detail}", name(&path))
    } else {
        format!("{} is already up to date ({detail})", name(&path))
    };
    log(&app, "calendar.import", &summary, &path, profile.as_deref().unwrap_or(""));
    Ok(ImportResult { report, summary, events: cal.events, can_undo: changed })
}

// ----------------------------------------------------------------- sources (links, holidays, bills)

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncResult {
    report: SyncReport,
    summary: String,
    events: Vec<Event>,
    sources: Vec<Source>,
    /// The website said nothing changed.
    not_modified: bool,
}

fn sync_summary(name: &str, r: &SyncReport, not_modified: bool) -> String {
    if not_modified {
        return format!("{name} is already up to date");
    }
    let detail = counts(&[(r.added, "added"), (r.updated, "updated"), (r.removed, "removed"), (r.unchanged, "unchanged")]);
    if r.added + r.updated + r.removed == 0 {
        format!("{name} is already up to date ({detail})")
    } else {
        format!("Updated {name}: {detail}")
    }
}

/// Make a source's events exactly match `events` (holiday packs and bills use this).
#[tauri::command]
pub fn cal_sync_source(app: AppHandle, source: Source, events: Vec<Event>) -> Result<SyncResult, String> {
    let _g = LOCK.lock().unwrap();
    if !matches!(source.kind.as_str(), "holidays" | "bills") || source.id.trim().is_empty() || source.id.contains('|') {
        return Err("Unknown calendar source.".into());
    }
    let mut cal = load(&app)?;
    let before = cal.clone();
    let mut src = source;
    src.last_sync = time::now_ms();
    src.last_error = None;
    let report = calendar::sync_source(&mut cal, &src, events, time::now_ms());
    // Nothing changed? Don't rewrite the file (or break an undo).
    let changed = report.added + report.updated + report.removed > 0 || before.sources.iter().find(|s| s.id == src.id).is_none_or(|s| Source { last_sync: 0, count: 0, ..s.clone() } != Source { last_sync: 0, count: 0, ..src.clone() });
    if changed {
        store(&app, &cal)?;
    }
    let summary = sync_summary(&src.name, &report, false);
    Ok(SyncResult { report, summary, events: cal.events, sources: cal.sources, not_modified: false })
}

/// Stop following a source and remove its events.
#[tauri::command]
pub fn cal_remove_source(app: AppHandle, id: String) -> Result<State, String> {
    let _g = LOCK.lock().unwrap();
    let mut cal = load(&app)?;
    cal.remove_source(&id, time::now_ms());
    store(&app, &cal)?;
    Ok(state(cal))
}

/// Rename a subscription, or change who it belongs to or its reminders.
#[tauri::command]
pub fn cal_source_update(app: AppHandle, id: String, name: Option<String>, member: Option<String>, alarms: Option<Vec<i32>>) -> Result<State, String> {
    let _g = LOCK.lock().unwrap();
    let mut cal = load(&app)?;
    let Some(src) = cal.sources.iter().find(|s| s.id == id).cloned() else { return Err("That subscription no longer exists.".into()) };
    let mut next = src.clone();
    if let Some(n) = name.filter(|n| !n.trim().is_empty()) {
        next.name = n.trim().to_string();
    }
    next.member = member.filter(|m| !m.is_empty());
    if let Some(a) = alarms {
        next.alarms = a;
    }
    // Apply the new owner and reminders to events already here.
    for e in cal.events.iter_mut().filter(|e| e.source == id) {
        e.member = next.member.clone();
        if next.kind != "bills" {
            e.alarms = next.alarms.clone();
            e.alarms.sort_unstable_by(|a, b| b.cmp(a));
            e.alarms.dedup();
        }
    }
    cal.upsert_source(next);
    store(&app, &cal)?;
    Ok(state(cal))
}

/// Download and apply one subscription. The network is used without holding the lock.
fn refresh_one(app: &AppHandle, id: &str) -> Result<SyncResult, String> {
    let src = {
        let _g = LOCK.lock().unwrap();
        load(app)?.sources.into_iter().find(|s| s.id == id && s.kind == "url").ok_or("That subscription no longer exists.")?
    };
    let url = src.url.clone().unwrap_or_default();
    let fetched = feed::fetch(&url, src.etag.as_deref(), src.last_modified.as_deref());

    let _g = LOCK.lock().unwrap();
    let mut cal = load(app)?;
    let Some(mut src) = cal.sources.iter().find(|s| s.id == id).cloned() else { return Err("That subscription was removed.".into()) };
    let now = time::now_ms();
    let outcome = match fetched {
        Err(e) => Err(e),
        Ok(Fetched::NotModified) => Ok(None),
        Ok(Fetched::Body { text, etag, last_modified }) => {
            if !text.contains("BEGIN:VCALENDAR") {
                Err("That link didn't give a calendar file. For Google Calendar, use “Secret address in iCal format”; for Outlook, the ICS link of a published calendar.".to_string())
            } else {
                match ics::parse(&text, &time::Zone::system()) {
                    Ok(doc) => Ok(Some((doc.events().cloned().collect::<Vec<Event>>(), etag, last_modified, calendar_name(&doc)))),
                    Err(e) => Err(e.to_string()),
                }
            }
        }
    };
    match outcome {
        Err(e) => {
            src.last_error = Some(e.clone());
            cal.upsert_source(src);
            store(app, &cal)?;
            Err(e)
        }
        Ok(None) => {
            src.last_sync = now;
            src.last_error = None;
            cal.upsert_source(src.clone());
            store(app, &cal)?;
            let report = SyncReport { unchanged: src.count, ..Default::default() };
            Ok(SyncResult { summary: sync_summary(&src.name, &report, true), report, events: cal.events, sources: cal.sources, not_modified: true })
        }
        Ok(Some((events, etag, last_modified, feed_name))) => {
            src.last_sync = now;
            src.last_error = None;
            src.etag = etag;
            src.last_modified = last_modified;
            if src.name.trim().is_empty() {
                src.name = feed_name.unwrap_or_else(|| src.url.as_deref().and_then(|u| feed::candidates(u).ok()).and_then(|c| c[0].split('/').nth(2).map(str::to_string)).unwrap_or_else(|| "Subscribed calendar".into()));
            }
            let report = calendar::sync_source(&mut cal, &src, events, now);
            store(app, &cal)?;
            Ok(SyncResult { summary: sync_summary(&src.name, &report, false), report, events: cal.events, sources: cal.sources, not_modified: false })
        }
    }
}

fn calendar_name(doc: &ics::Document) -> Option<String> {
    doc.header.iter().filter_map(|l| ics::parse_line(l)).find(|l| l.name == "X-WR-CALNAME").map(|l| ics::unescape(&l.value)).filter(|n| !n.trim().is_empty())
}

/// Subscribe to a calendar by link.
#[tauri::command]
pub async fn cal_sub_add(app: AppHandle, url: String, name: Option<String>, member: Option<String>, alarms: Vec<i32>, profile: Option<String>) -> Result<SyncResult, String> {
    let urls = feed::candidates(&url)?; // a clear message before anything is stored
    let id = format!("sub-{}", &calendar::new_uid()[..8]);
    {
        let _g = LOCK.lock().unwrap();
        let mut cal = load(&app)?;
        if let Some(existing) = cal.sources.iter().find(|s| s.kind == "url" && s.url.as_deref().is_some_and(|u| feed::candidates(u).ok().is_some_and(|c| c[0] == urls[0]))) {
            return Err(format!("You already follow this calendar (“{}”).", existing.name));
        }
        cal.upsert_source(Source {
            id: id.clone(),
            kind: "url".into(),
            name: name.map(|n| n.trim().to_string()).unwrap_or_default(), // empty: use the calendar's own name
            url: Some(url.trim().to_string()),
            member: member.filter(|m| !m.is_empty()),
            alarms,
            ..Default::default()
        });
        store(&app, &cal)?;
    }
    let app2 = app.clone();
    let id2 = id.clone();
    match tauri::async_runtime::spawn_blocking(move || refresh_one(&app2, &id2)).await.map_err(|e| e.to_string())? {
        Ok(mut r) => {
            let src_name = r.sources.iter().find(|s| s.id == id).map(|s| s.name.clone()).unwrap_or_default();
            r.summary = format!("Subscribed to {src_name}: {}", counts(&[(r.report.added, "events added")]));
            log_text(&app, "calendar.subscribe", &r.summary, profile.as_deref().unwrap_or(""));
            Ok(r)
        }
        Err(e) => {
            // Don't leave a subscription that never worked.
            let _g = LOCK.lock().unwrap();
            let mut cal = load(&app)?;
            cal.remove_source(&id, time::now_ms());
            store(&app, &cal)?;
            Err(e)
        }
    }
}

/// Refresh one subscription (or every one). Returns what each did; failures are kept
/// on the source (`lastError`) and reported here too.
#[tauri::command]
pub async fn cal_sub_refresh(app: AppHandle, id: Option<String>, profile: Option<String>, quiet: Option<bool>) -> Result<RefreshResult, String> {
    let ids: Vec<String> = {
        let _g = LOCK.lock().unwrap();
        load(&app)?.sources.into_iter().filter(|s| s.kind == "url" && id.as_ref().is_none_or(|i| *i == s.id)).map(|s| s.id).collect()
    };
    let app2 = app.clone();
    let results = tauri::async_runtime::spawn_blocking(move || ids.into_iter().map(|id| (id.clone(), refresh_one(&app2, &id))).collect::<Vec<_>>()).await.map_err(|e| e.to_string())?;
    let mut messages = Vec::new();
    let mut errors = Vec::new();
    for (sid, r) in results {
        match r {
            Ok(r) => messages.push(r.summary),
            Err(e) => {
                let name = load(&app).ok().and_then(|c| c.sources.into_iter().find(|s| s.id == sid)).map(|s| s.name).unwrap_or_default();
                errors.push(format!("{name}: {e}"));
            }
        }
    }
    let st = {
        let _g = LOCK.lock().unwrap();
        state(load(&app)?)
    };
    if !quiet.unwrap_or(false) {
        if let Some(m) = messages.first() {
            log_text(&app, "calendar.subscribe", m, profile.as_deref().unwrap_or(""));
        }
    }
    Ok(RefreshResult { messages, errors, events: st.events, sources: st.sources })
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RefreshResult {
    messages: Vec<String>,
    errors: Vec<String>,
    events: Vec<Event>,
    sources: Vec<Source>,
}

fn log_text(app: &AppHandle, tool: &str, summary: &str, profile: &str) {
    let outcome = Outcome { summary: summary.to_string(), outputs: vec![], before: 0, after: 0, details: Value::Null };
    let _ = history::append(app, HistoryEntry::new(tool, &outcome, profile));
    let _ = app.emit("history://changed", ());
}
