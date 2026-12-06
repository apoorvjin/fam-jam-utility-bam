//! Merge, split and organize built on [`assemble`](super::assemble).

use std::path::{Path, PathBuf};

use serde::Deserialize;

use super::assemble::{assemble, OutlineEntry, PageRef};
use super::{open, save};
use crate::{paths, ranges, Error, Progress, Result};

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PdfInput {
    pub path: PathBuf,
    #[serde(default)]
    pub password: Option<String>,
    /// Optional page selection like `1-3, 7`. Empty = all pages.
    #[serde(default)]
    pub pages: Option<String>,
}

/// Merge several PDFs (optionally only some pages of each) into one file.
pub fn merge(inputs: &[PdfInput], output: &Path, add_bookmarks: bool, progress: &Progress) -> Result<u64> {
    if inputs.is_empty() {
        return Err(Error::invalid("Add at least one PDF to merge"));
    }
    let mut docs = Vec::with_capacity(inputs.len());
    let mut refs = Vec::new();
    let mut outline = Vec::new();
    for (i, input) in inputs.iter().enumerate() {
        progress.item(i, inputs.len() + 1, &format!("Reading {}", paths::stem(&input.path)))?;
        let doc = open(&input.path, input.password.as_deref())?;
        let count = doc.get_pages().len() as u32;
        let pages = ranges::parse_pages(input.pages.as_deref().unwrap_or(""), count)?;
        if add_bookmarks {
            outline.push(OutlineEntry { title: paths::stem(&input.path), page_index: refs.len() });
        }
        refs.extend(pages.into_iter().map(|page| PageRef { doc: i, page, rotate: 0 }));
        docs.push(doc);
    }
    progress.step(0.9, "Putting pages together")?;
    let mut out = assemble(docs, &refs, &outline)?;
    save(&mut out, output)
}

#[derive(Debug, Clone, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum SplitMode {
    /// Each comma-separated range becomes its own file: `1-3, 4-6, 7-end`.
    Ranges { spec: String },
    /// A new file every N pages.
    EveryN { n: u32 },
    /// One file per page.
    EachPage,
    /// Pull the selected pages out into a single new file.
    Extract { spec: String },
}

/// Split a PDF into several files inside `out_dir`. Returns created files.
pub fn split(input: &PdfInput, mode: &SplitMode, out_dir: &Path, progress: &Progress) -> Result<Vec<PathBuf>> {
    let doc = open(&input.path, input.password.as_deref())?;
    let count = doc.get_pages().len() as u32;
    let base = paths::stem(&input.path);
    let groups: Vec<Vec<u32>> = match mode {
        SplitMode::Ranges { spec } => ranges::parse_groups(spec, count)?,
        SplitMode::Extract { spec } => vec![ranges::parse_pages(spec, count)?],
        SplitMode::EveryN { n } => {
            let n = (*n).max(1);
            (1..=count).collect::<Vec<_>>().chunks(n as usize).map(|c| c.to_vec()).collect()
        }
        SplitMode::EachPage => (1..=count).map(|p| vec![p]).collect(),
    };
    let mut created = Vec::with_capacity(groups.len());
    for (i, group) in groups.iter().enumerate() {
        progress.item(i, groups.len(), &format!("Making part {} of {}", i + 1, groups.len()))?;
        let refs: Vec<PageRef> = group.iter().map(|&page| PageRef { doc: 0, page, rotate: 0 }).collect();
        let tag = describe_pages(group);
        let path = paths::unique_output(out_dir, &base, &tag, "pdf");
        let mut out = assemble(vec![doc.clone()], &refs, &[])?;
        save(&mut out, &path)?;
        created.push(path);
    }
    progress.step(1.0, "Done")?;
    Ok(created)
}

/// "page 3", "pages 1-4", "pages 1-2, 5".
fn describe_pages(pages: &[u32]) -> String {
    if pages.len() == 1 {
        return format!("page {}", pages[0]);
    }
    let mut parts: Vec<String> = Vec::new();
    let mut i = 0;
    while i < pages.len() {
        let start = pages[i];
        let mut end = start;
        while i + 1 < pages.len() && pages[i + 1] == end + 1 {
            end += 1;
            i += 1;
        }
        parts.push(if start == end { start.to_string() } else { format!("{start}-{end}") });
        i += 1;
    }
    let s = format!("pages {}", parts.join(", "));
    if s.len() > 40 { format!("pages {}-{}", pages[0], pages[pages.len() - 1]) } else { s }
}

/// Re-arrange, rotate, delete or duplicate pages of one PDF. `pages` uses `doc: 0`.
pub fn organize(input: &PdfInput, pages: &[PageRef], output: &Path, progress: &Progress) -> Result<u64> {
    progress.step(0.1, "Reading PDF")?;
    let doc = open(&input.path, input.password.as_deref())?;
    progress.step(0.5, "Arranging pages")?;
    let mut out = assemble(vec![doc], pages, &[])?;
    save(&mut out, output)
}

/// Rotate selected pages (empty spec = all) by `degrees` clockwise.
pub fn rotate(input: &PdfInput, spec: &str, degrees: i32, output: &Path, progress: &Progress) -> Result<u64> {
    let doc = open(&input.path, input.password.as_deref())?;
    let count = doc.get_pages().len() as u32;
    let selected: std::collections::HashSet<u32> = ranges::parse_pages(spec, count)?.into_iter().collect();
    let refs: Vec<PageRef> = (1..=count)
        .map(|page| PageRef { doc: 0, page, rotate: if selected.contains(&page) { degrees } else { 0 } })
        .collect();
    progress.step(0.5, "Rotating pages")?;
    let mut out = assemble(vec![doc], &refs, &[])?;
    save(&mut out, output)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::pdf::testutil::{page_text, sample};

    fn write(doc: &mut lopdf::Document, dir: &Path, name: &str) -> PathBuf {
        let p = dir.join(name);
        crate::pdf::save(doc, &p).unwrap();
        p
    }

    #[test]
    fn merge_split_rotate() {
        let dir = tempfile::tempdir().unwrap();
        let a = write(&mut sample(2, "A"), dir.path(), "a.pdf");
        let b = write(&mut sample(5, "B"), dir.path(), "b.pdf");
        let out = dir.path().join("m.pdf");
        merge(
            &[
                PdfInput { path: a.clone(), password: None, pages: None },
                PdfInput { path: b.clone(), password: None, pages: Some("2-3".into()) },
            ],
            &out,
            true,
            &Progress::none(),
        )
        .unwrap();
        let m = lopdf::Document::load(&out).unwrap();
        assert_eq!(m.get_pages().len(), 4);
        assert!(page_text(&m, 3).contains("B page 2"));

        let parts = split(
            &PdfInput { path: b.clone(), password: None, pages: None },
            &SplitMode::EveryN { n: 2 },
            dir.path(),
            &Progress::none(),
        )
        .unwrap();
        assert_eq!(parts.len(), 3);
        assert!(parts[0].file_name().unwrap().to_string_lossy().contains("pages 1-2"));
        assert_eq!(lopdf::Document::load(&parts[2]).unwrap().get_pages().len(), 1);

        let r = dir.path().join("r.pdf");
        rotate(&PdfInput { path: b, password: None, pages: None }, "1", 90, &r, &Progress::none()).unwrap();
        let rd = lopdf::Document::load(&r).unwrap();
        assert_eq!(crate::pdf::page_rotation(&rd, rd.get_pages()[&1]), 90);
        assert_eq!(crate::pdf::page_rotation(&rd, rd.get_pages()[&2]), 0);
    }
}
