//! Recent jobs + preferences, stored as small JSON files in the app's data folder.

use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use serde_json::Value;
use tauri::{AppHandle, Manager};

use crate::tools::Outcome;

const MAX_HISTORY: usize = 300;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HistoryEntry {
    pub id: String,
    pub tool: String,
    pub title: String,
    pub outputs: Vec<PathBuf>,
    pub before: u64,
    pub after: u64,
    pub at: u64,
    #[serde(default)]
    pub profile: String,
}

impl HistoryEntry {
    pub fn new(tool: &str, outcome: &Outcome, profile: &str) -> Self {
        let at = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0);
        Self {
            id: format!("{at}-{tool}"),
            tool: tool.to_string(),
            title: outcome.summary.clone(),
            outputs: outcome.outputs.clone(),
            before: outcome.before,
            after: outcome.after,
            at,
            profile: profile.to_string(),
        }
    }
}

pub(crate) fn data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

pub(crate) fn read_json<T: for<'de> Deserialize<'de> + Default>(path: &std::path::Path) -> T {
    std::fs::read(path).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default()
}

pub(crate) fn write_json<T: Serialize>(path: &std::path::Path, value: &T) -> Result<(), String> {
    let bytes = serde_json::to_vec_pretty(value).map_err(|e| e.to_string())?;
    fjub_core::paths::write_atomic(path, &bytes).map_err(|e| e.to_string())
}

static LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());

pub fn append(app: &AppHandle, entry: HistoryEntry) -> Result<(), String> {
    let _guard = LOCK.lock().unwrap();
    let path = data_dir(app)?.join("history.json");
    let mut list: Vec<HistoryEntry> = read_json(&path);
    list.insert(0, entry);
    list.truncate(MAX_HISTORY);
    write_json(&path, &list)
}

#[tauri::command]
pub fn get_history(app: AppHandle) -> Result<Vec<HistoryEntry>, String> {
    let _guard = LOCK.lock().unwrap();
    Ok(read_json(&data_dir(&app)?.join("history.json")))
}

#[tauri::command]
pub fn add_history(app: AppHandle, entry: HistoryEntry) -> Result<(), String> {
    append(&app, entry)
}

#[tauri::command]
pub fn clear_history(app: AppHandle, profile: Option<String>) -> Result<(), String> {
    let _guard = LOCK.lock().unwrap();
    let path = data_dir(&app)?.join("history.json");
    let list: Vec<HistoryEntry> = read_json(&path);
    let kept: Vec<HistoryEntry> = match profile {
        Some(p) => list.into_iter().filter(|e| e.profile != p).collect(),
        None => vec![],
    };
    write_json(&path, &kept)
}

/// Preferences (profiles, favourites, custom presets, theme…) are owned by the UI.
#[tauri::command]
pub fn load_prefs(app: AppHandle) -> Result<Value, String> {
    let path = data_dir(&app)?.join("prefs.json");
    Ok(std::fs::read(&path).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or(Value::Null))
}

#[tauri::command]
pub fn save_prefs(app: AppHandle, prefs: Value) -> Result<(), String> {
    write_json(&data_dir(&app)?.join("prefs.json"), &prefs)
}
