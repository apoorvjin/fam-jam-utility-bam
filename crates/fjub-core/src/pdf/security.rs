//! Add or remove PDF passwords (AES-256).

use std::collections::BTreeMap;
use std::path::Path;
use std::sync::Arc;

use lopdf::encryption::crypt_filters::{Aes256CryptFilter, CryptFilter};
use lopdf::{EncryptionState, EncryptionVersion, Permissions};
use serde::Deserialize;

use super::{open, save};
use crate::{Error, Progress, Result};

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProtectOptions {
    /// Needed to open the PDF.
    pub password: String,
    #[serde(default = "yes")]
    pub allow_printing: bool,
    #[serde(default = "yes")]
    pub allow_copying: bool,
    /// Password of the input, if it already has one.
    #[serde(default)]
    pub current_password: Option<String>,
}

fn yes() -> bool {
    true
}

pub fn protect(input: &Path, output: &Path, opts: &ProtectOptions, progress: &Progress) -> Result<u64> {
    if opts.password.chars().count() < 4 {
        return Err(Error::invalid("Please use a password with at least 4 characters"));
    }
    progress.step(0.2, "Reading PDF")?;
    let mut doc = open(input, opts.current_password.as_deref())?;
    let mut permissions = Permissions::empty();
    if opts.allow_printing {
        permissions |= Permissions::PRINTABLE | Permissions::PRINTABLE_IN_HIGH_QUALITY;
    }
    if opts.allow_copying {
        permissions |= Permissions::COPYABLE | Permissions::COPYABLE_FOR_ACCESSIBILITY;
    }
    // Owner password: random, so nobody can lift the restrictions without the tool.
    let mut owner = [0u8; 24];
    let mut key = [0u8; 32];
    getrandom::fill(&mut owner).map_err(|e| Error::invalid(e.to_string()))?;
    getrandom::fill(&mut key).map_err(|e| Error::invalid(e.to_string()))?;
    let owner: String = owner.iter().map(|b| format!("{b:02x}")).collect();
    let owner_password = if opts.allow_printing && opts.allow_copying { opts.password.clone() } else { owner };

    progress.step(0.5, "Locking PDF")?;
    let filter: Arc<dyn CryptFilter> = Arc::new(Aes256CryptFilter);
    let state = EncryptionState::try_from(EncryptionVersion::V5 {
        encrypt_metadata: true,
        crypt_filters: BTreeMap::from([(b"StdCF".to_vec(), filter)]),
        file_encryption_key: &key,
        stream_filter: b"StdCF".to_vec(),
        string_filter: b"StdCF".to_vec(),
        owner_password: &owner_password,
        user_password: &opts.password,
        permissions,
    })
    .map_err(|e| Error::Pdf(e.to_string()))?;
    doc.change_producer("Fam Jam Utility Bam");
    doc.encrypt(&state)?;
    // Encrypted documents are written without object streams for maximum compatibility.
    let mut bytes = Vec::new();
    doc.save_to(&mut bytes).map_err(|e| Error::Pdf(e.to_string()))?;
    crate::paths::write_atomic(output, &bytes)?;
    Ok(bytes.len() as u64)
}

/// Remove the password from a PDF you know the password of.
pub fn unlock(input: &Path, password: &str, output: &Path, progress: &Progress) -> Result<u64> {
    progress.step(0.3, "Unlocking PDF")?;
    let mut doc = open(input, Some(password))?;
    doc.encryption_state = None;
    save(&mut doc, output)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::pdf::testutil::sample;

    #[test]
    fn protect_then_unlock() {
        let dir = tempfile::tempdir().unwrap();
        let input = dir.path().join("in.pdf");
        crate::pdf::save(&mut sample(2, "S"), &input).unwrap();
        let locked = dir.path().join("locked.pdf");
        protect(
            &input,
            &locked,
            &ProtectOptions { password: "family".into(), allow_printing: true, allow_copying: false, current_password: None },
            &Progress::none(),
        )
        .unwrap();
        assert!(matches!(crate::pdf::open(&locked, None), Err(Error::PasswordRequired)));
        assert!(matches!(crate::pdf::open(&locked, Some("nope")), Err(Error::WrongPassword)));
        let info = crate::pdf::info(&locked, None).unwrap();
        assert!(info.encrypted);
        let open_doc = crate::pdf::open(&locked, Some("family")).unwrap();
        assert_eq!(open_doc.get_pages().len(), 2);

        let unlocked = dir.path().join("unlocked.pdf");
        unlock(&locked, "family", &unlocked, &Progress::none()).unwrap();
        let doc = crate::pdf::open(&unlocked, None).unwrap();
        assert!(doc.extract_text(&[1]).unwrap().contains("S page 1"));
    }
}
