//! Small JSON documents the screens keep (bills, resumes, invites, videos). Each save keeps the
//! previous version next to it as `<name>.json.bak`, so a bad save can be recovered.

use std::sync::Mutex;

use serde_json::Value;
use tauri::AppHandle;

use crate::history;

static LOCK: Mutex<()> = Mutex::new(());
const NAMES: &[&str] = &["bills", "resumes", "invites", "videos"];

fn path(app: &AppHandle, name: &str) -> Result<std::path::PathBuf, String> {
    if !NAMES.contains(&name) {
        return Err(format!("Unknown document “{name}”."));
    }
    Ok(history::data_dir(app)?.join(format!("{name}.json")))
}

/// The saved document, or null if there is none yet.
#[tauri::command]
pub fn store_get(app: AppHandle, name: String) -> Result<Value, String> {
    let _g = LOCK.lock().unwrap();
    let p = path(&app, &name)?;
    match std::fs::read(&p) {
        Ok(bytes) => serde_json::from_slice(&bytes).map_err(|_| format!("{name}.json could not be read. The last good copy is {name}.json.bak in the app's data folder.")),
        Err(_) => Ok(Value::Null),
    }
}

#[tauri::command]
pub fn store_set(app: AppHandle, name: String, value: Value) -> Result<(), String> {
    let _g = LOCK.lock().unwrap();
    let p = path(&app, &name)?;
    if p.exists() {
        let _ = std::fs::copy(&p, p.with_extension("json.bak"));
    }
    history::write_json(&p, &value)
}
