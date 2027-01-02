//! Fam Jam Utility Bam — desktop shell.

mod calendar;
mod feed;
mod history;
mod jobs;
mod store;
mod song_player;
mod tools;
mod video;

use std::path::PathBuf;

use tauri::Manager;

fn temp_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_cache_dir().map_err(|e| e.to_string())?.join("converted");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

fn percent_decode(s: &str) -> String {
    let bytes = s.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let Ok(v) = u8::from_str_radix(&s[i + 1..i + 3], 16) {
                out.push(v);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// Write raw bytes sent from the window (PDF→image pages, converted iPhone photos).
/// The target path travels in the `x-path` header (URI-encoded).
#[tauri::command]
fn write_file(request: tauri::ipc::Request<'_>) -> Result<String, String> {
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else {
        return Err("expected raw bytes".into());
    };
    let path = request
        .headers()
        .get("x-path")
        .and_then(|v| v.to_str().ok())
        .map(percent_decode)
        .ok_or("missing x-path header")?;
    let path = PathBuf::from(path);
    fjub_core::paths::write_atomic(&path, bytes).map_err(|e| e.to_string())?;
    Ok(path.to_string_lossy().into_owned())
}

/// A file name that does not exist yet: `<dir>/<base> (<tag>).<ext>`.
#[tauri::command]
fn unique_path(dir: PathBuf, base: String, tag: String, ext: String) -> String {
    fjub_core::paths::unique_output(&dir, &fjub_core::paths::sanitize_file_name(&base), &tag, &ext)
        .to_string_lossy()
        .into_owned()
}

/// Where converted iPhone (HEIC) photos are kept while you work with them.
#[tauri::command]
fn temp_path(app: tauri::AppHandle, name: String) -> Result<String, String> {
    let dir = temp_dir(&app)?;
    let p = fjub_core::paths::unique_output(&dir, &fjub_core::paths::sanitize_file_name(&name), "", "jpg");
    Ok(p.to_string_lossy().into_owned())
}

#[tauri::command]
fn file_size(path: PathBuf) -> u64 {
    fjub_core::paths::file_size(&path)
}

#[tauri::command]
fn path_exists(path: PathBuf) -> bool {
    path.exists()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .manage(jobs::Jobs::default())
        .setup(|app| {
            // Clear converted photos from earlier sessions.
            if let Ok(dir) = temp_dir(app.handle()) {
                let _ = std::fs::remove_dir_all(&dir);
            }
            video::tidy(app.handle());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            jobs::run_tool,
            jobs::cancel_job,
            history::get_history,
            history::add_history,
            history::clear_history,
            history::load_prefs,
            history::save_prefs,
            calendar::cal_load,
            calendar::cal_state,
            calendar::cal_import_people,
            calendar::cal_sync_source,
            calendar::cal_remove_source,
            calendar::cal_source_update,
            calendar::cal_sub_add,
            calendar::cal_sub_refresh,
            store::store_get,
            store::store_set,
            calendar::cal_save,
            calendar::cal_delete,
            calendar::cal_import,
            calendar::cal_undo_import,
            calendar::cal_export,
            tools::pdf_info,
            tools::photo_info,
            tools::thumbnail,
            tools::preview_rename,
            video::video_ready,
            video::video_still,
            video::video_strip,
            video::video_jpeg,
            video::video_title_path,
            video::pictures_folder,
            song_player::song_player,
            write_file,
            unique_path,
            temp_path,
            file_size,
            path_exists,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Fam Jam Utility Bam");
}

#[cfg(test)]
mod tests {
    #[test]
    fn decodes() {
        assert_eq!(super::percent_decode("%2Fhome%2Fa%20b.png"), "/home/a b.png");
        assert_eq!(super::percent_decode("abc%"), "abc%");
    }
}
