//! Parse friendly page ranges such as `1-3, 7, 10-end`.

use crate::{Error, Result};

/// Parse `spec` into 1-based page numbers (order and duplicates preserved).
/// An empty spec means "all pages".
pub fn parse_pages(spec: &str, page_count: u32) -> Result<Vec<u32>> {
    Ok(parse_groups(spec, page_count)?.into_iter().flatten().collect())
}

/// Parse `spec` into groups, one per comma-separated part. Used by "split by ranges",
/// where each group becomes its own file.
pub fn parse_groups(spec: &str, page_count: u32) -> Result<Vec<Vec<u32>>> {
    let spec = spec.trim();
    if spec.is_empty() {
        return Ok(vec![(1..=page_count).collect()]);
    }
    let mut groups = Vec::new();
    for part in spec.split([',', ';']) {
        let part = part.trim();
        if part.is_empty() {
            continue;
        }
        let parse_one = |s: &str| -> Result<u32> {
            let s = s.trim().to_ascii_lowercase();
            if s == "end" || s == "last" || s == "n" {
                return Ok(page_count);
            }
            let n: u32 = s
                .parse()
                .map_err(|_| Error::invalid(format!("\"{part}\" is not a page number or range")))?;
            if n == 0 || n > page_count {
                return Err(Error::invalid(format!(
                    "Page {n} does not exist (this PDF has {page_count} pages)"
                )));
            }
            Ok(n)
        };
        let group: Vec<u32> = if let Some((a, b)) = part.split_once('-') {
            let a = if a.trim().is_empty() { 1 } else { parse_one(a)? };
            let b = if b.trim().is_empty() { page_count } else { parse_one(b)? };
            if a <= b {
                (a..=b).collect()
            } else {
                (b..=a).rev().collect()
            }
        } else {
            vec![parse_one(part)?]
        };
        groups.push(group);
    }
    if groups.is_empty() {
        return Err(Error::invalid("No pages selected"));
    }
    Ok(groups)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_ranges() {
        assert_eq!(parse_pages("1-3, 7, 9-end", 10).unwrap(), vec![1, 2, 3, 7, 9, 10]);
        assert_eq!(parse_pages("", 3).unwrap(), vec![1, 2, 3]);
        assert_eq!(parse_pages("3-1", 3).unwrap(), vec![3, 2, 1]);
        assert_eq!(parse_pages("-2", 5).unwrap(), vec![1, 2]);
        assert_eq!(parse_groups("1-2,3", 3).unwrap(), vec![vec![1, 2], vec![3]]);
        assert!(parse_pages("0", 3).is_err());
        assert!(parse_pages("4", 3).is_err());
        assert!(parse_pages("abc", 3).is_err());
    }
}
