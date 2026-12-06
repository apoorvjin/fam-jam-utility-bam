//! The one primitive behind merge, split, reorder, rotate and delete:
//! build a brand-new PDF from an ordered list of pages taken from source PDFs.

use std::collections::BTreeMap;

use lopdf::{dictionary, Document, Object, ObjectId};

use super::{inherited, page_rotation};
use crate::{Error, Result};

/// One page in the output.
#[derive(Debug, Clone, Copy, serde::Deserialize, serde::Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PageRef {
    /// Index into the list of source documents.
    pub doc: usize,
    /// 1-based page number in that document.
    pub page: u32,
    /// Extra clockwise rotation in degrees (0, 90, 180, 270).
    #[serde(default)]
    pub rotate: i32,
}

/// A bookmark to add to the output, pointing at an output page index (0-based).
pub struct OutlineEntry {
    pub title: String,
    pub page_index: usize,
}

/// Build a new document. Source documents are consumed.
pub fn assemble(sources: Vec<Document>, pages: &[PageRef], outline: &[OutlineEntry]) -> Result<Document> {
    if pages.is_empty() {
        return Err(Error::invalid("No pages to put in the new PDF"));
    }
    let mut out = Document::with_version("1.7");
    let pages_id = out.new_object_id();
    let mut next_id = out.max_id + 1;
    // For every source: map page number -> page object id in `out`.
    let mut page_maps: Vec<BTreeMap<u32, ObjectId>> = Vec::with_capacity(sources.len());

    let used: std::collections::HashSet<usize> = pages.iter().map(|p| p.doc).collect();

    for (index, mut doc) in sources.into_iter().enumerate() {
        if !used.contains(&index) {
            page_maps.push(BTreeMap::new());
            continue;
        }
        // Make inherited attributes explicit so pages survive leaving their old tree.
        let source_pages = doc.get_pages();
        for &page_id in source_pages.values() {
            let mut page = doc.get_dictionary(page_id)?.clone();
            for key in [&b"MediaBox"[..], b"CropBox", b"Resources"] {
                if !page.has(key) {
                    if let Some(v) = inherited(&doc, page_id, key) {
                        page.set(key.to_vec(), v);
                    }
                }
            }
            page.set("Rotate", page_rotation(&doc, page_id));
            if !page.has(b"MediaBox") {
                page.set("MediaBox", vec![0.into(), 0.into(), 612.into(), 792.into()]);
            }
            doc.objects.insert(page_id, Object::Dictionary(page));
        }
        doc.renumber_objects_with(next_id);
        next_id = doc.max_id + 1;
        let map = doc.get_pages();
        let page_ids: std::collections::HashSet<ObjectId> = map.values().copied().collect();
        for (id, object) in doc.objects {
            let skip = matches!(object.type_name().unwrap_or(b""), b"Catalog" | b"Pages" | b"Outlines" | b"Outline");
            if !skip || page_ids.contains(&id) {
                out.objects.insert(id, object);
            }
        }
        page_maps.push(map);
    }
    out.max_id = next_id.saturating_sub(1);

    let mut kids = Vec::with_capacity(pages.len());
    let mut seen = std::collections::HashSet::new();
    let mut output_ids = Vec::with_capacity(pages.len());
    for p in pages {
        let src_id = *page_maps
            .get(p.doc)
            .and_then(|m| m.get(&p.page))
            .ok_or_else(|| Error::invalid(format!("Page {} does not exist", p.page)))?;
        let mut dict = out.get_dictionary(src_id)?.clone();
        let base = dict.get(b"Rotate").ok().and_then(|o| o.as_i64().ok()).unwrap_or(0);
        dict.set("Rotate", (base + p.rotate as i64).rem_euclid(360));
        dict.set("Parent", pages_id);
        // Drop links to the old structure tree, which we do not carry over.
        dict.remove(b"StructParents");
        let id = if seen.insert(src_id) {
            out.objects.insert(src_id, Object::Dictionary(dict));
            src_id
        } else {
            // Same page used twice: needs its own page object.
            out.add_object(dict)
        };
        kids.push(Object::Reference(id));
        output_ids.push(id);
    }
    out.objects.insert(
        pages_id,
        Object::Dictionary(dictionary! { "Type" => "Pages", "Count" => kids.len() as i64, "Kids" => kids }),
    );
    let catalog_id = out.add_object(dictionary! { "Type" => "Catalog", "Pages" => pages_id });
    out.trailer.set("Root", catalog_id);

    if !outline.is_empty() {
        for entry in outline {
            if let Some(&page_id) = output_ids.get(entry.page_index) {
                out.add_bookmark(lopdf::Bookmark::new(entry.title.clone(), [0.0, 0.0, 0.0], 0, page_id), None);
            }
        }
        if let Some(outline_id) = out.build_outline() {
            if let Ok(cat) = out.get_dictionary_mut(catalog_id) {
                cat.set("Outlines", outline_id);
                cat.set("PageMode", "UseOutlines");
            }
        }
    }

    // Annotations may point to pages that were not kept; drop those dangling /P and /Dest entries.
    out.prune_objects();
    out.renumber_objects();
    out.adjust_zero_pages();
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::pdf::testutil::{page_text, sample};

    #[test]
    fn merges_and_reorders() {
        let a = sample(2, "A");
        let b = sample(3, "B");
        let refs = [
            PageRef { doc: 1, page: 3, rotate: 0 },
            PageRef { doc: 0, page: 1, rotate: 90 },
            PageRef { doc: 1, page: 3, rotate: 0 },
        ];
        let mut out = assemble(vec![a, b], &refs, &[OutlineEntry { title: "B".into(), page_index: 0 }]).unwrap();
        let bytes = crate::pdf::to_bytes(&mut out).unwrap();
        let back = Document::load_mem(&bytes).unwrap();
        assert_eq!(back.get_pages().len(), 3);
        assert!(page_text(&back, 1).contains("B page 3"));
        assert!(page_text(&back, 2).contains("A page 1"));
        let p2 = back.get_pages()[&2];
        assert_eq!(crate::pdf::page_rotation(&back, p2), 90);
    }
}
