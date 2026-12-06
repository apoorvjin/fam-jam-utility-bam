//! Output naming: never overwrite anything, always produce a friendly new name.

use std::path::{Path, PathBuf};

use crate::{Error, Result};

/// File stem of `path` ("Holiday" for "/x/Holiday.jpg").
pub fn stem(path: &Path) -> String {
    path.file_stem().map(|s| s.to_string_lossy().into_owned()).unwrap_or_else(|| "file".into())
}

/// Build `dir/<base> (<tag>).<ext>` and make it unique: `… (tag 2).ext`, `… (tag 3).ext`.
pub fn unique_output(dir: &Path, base: &str, tag: &str, ext: &str) -> PathBuf {
    let make = |n: u32| {
        let suffix = match (tag.is_empty(), n) {
            (true, 1) => String::new(),
            (true, n) => format!(" ({n})"),
            (false, 1) => format!(" ({tag})"),
            (false, n) => format!(" ({tag} {n})"),
        };
        dir.join(format!("{base}{suffix}.{ext}"))
    };
    let mut n = 1;
    loop {
        let candidate = make(n);
        if !candidate.exists() {
            return candidate;
        }
        n += 1;
    }
}

/// Write bytes to `path` atomically: write a temp file next to it and rename.
pub fn write_atomic(path: &Path, bytes: &[u8]) -> Result<()> {
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent).map_err(|e| Error::io(parent, e))?;
    }
    let tmp = path.with_extension(format!(
        "{}.fjub-tmp",
        path.extension().map(|e| e.to_string_lossy().into_owned()).unwrap_or_default()
    ));
    std::fs::write(&tmp, bytes).map_err(|e| Error::io(&tmp, e))?;
    std::fs::rename(&tmp, path).map_err(|e| {
        let _ = std::fs::remove_file(&tmp);
        Error::io(path, e)
    })
}

pub fn read(path: &Path) -> Result<Vec<u8>> {
    std::fs::read(path).map_err(|e| Error::io(path, e))
}

pub fn file_size(path: &Path) -> u64 {
    std::fs::metadata(path).map(|m| m.len()).unwrap_or(0)
}

/// Remove characters that are not allowed in file names on Windows/macOS/Linux.
pub fn sanitize_file_name(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .map(|c| if matches!(c, '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|') || c.is_control() { '_' } else { c })
        .collect();
    let trimmed = cleaned.trim().trim_end_matches('.').to_string();
    if trimmed.is_empty() { "file".into() } else { trimmed }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn unique_names() {
        let dir = tempfile::tempdir().unwrap();
        let a = unique_output(dir.path(), "Tax", "merged", "pdf");
        assert_eq!(a.file_name().unwrap(), "Tax (merged).pdf");
        std::fs::write(&a, b"x").unwrap();
        let b = unique_output(dir.path(), "Tax", "merged", "pdf");
        assert_eq!(b.file_name().unwrap(), "Tax (merged 2).pdf");
        assert_eq!(sanitize_file_name("a/b:c?"), "a_b_c_");
    }
}
