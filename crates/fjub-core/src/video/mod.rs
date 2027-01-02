//! Making short videos (reels) from a family's own photos and clips.
//!
//! FFmpeg is run as a separate program and only reads and writes media. Choosing moments, finding
//! beats, putting pictures together and mixing sound all happen here.

pub mod beats;
pub mod decode;
pub mod hdr;
pub mod moments;
pub mod preview;
pub mod probe;
pub mod render;
pub mod scan;
pub mod sound;

#[cfg(test)]
mod tests;

use std::ffi::OsString;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

use crate::{Error, Result};

/// The FFmpeg program to use.
#[derive(Debug, Clone)]
pub struct Engine {
    pub ffmpeg: PathBuf,
}

const MISSING: &str = "The video engine (FFmpeg) was not found. Reinstall the app, or install FFmpeg on this computer.";

impl Engine {
    /// The copy shipped next to the app, or else one installed on the computer.
    pub fn find(beside: Option<&Path>) -> Result<Engine> {
        let exe = if cfg!(windows) { "ffmpeg.exe" } else { "ffmpeg" };
        let mut places: Vec<PathBuf> = Vec::new();
        places.extend(std::env::var_os("FJUB_FFMPEG").map(PathBuf::from));
        places.extend(beside.map(|d| d.join(exe)));
        places.extend(std::env::var_os("PATH").iter().flat_map(std::env::split_paths).map(|d| d.join(exe)));
        // Apps opened from the Dock don't get the terminal's PATH.
        places.extend(["/opt/homebrew/bin/ffmpeg", "/usr/local/bin/ffmpeg", "/usr/bin/ffmpeg"].map(PathBuf::from));
        places.into_iter().find(|p| p.is_file()).map(|ffmpeg| Engine { ffmpeg }).ok_or_else(|| Error::invalid(MISSING))
    }

    pub(crate) fn command(&self) -> Command {
        let mut c = Command::new(&self.ffmpeg);
        c.args(["-hide_banner", "-nostdin"]).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null());
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            c.creation_flags(0x0800_0000); // no console window
        }
        c
    }

    /// The best H.264 writer this FFmpeg has: a name, and its options.
    pub fn h264(&self) -> Result<(&'static str, &'static [&'static str])> {
        let out = self.command().arg("-encoders").stdout(Stdio::piped()).output().map_err(|e| Error::io(&self.ffmpeg, e))?;
        let list = String::from_utf8_lossy(&out.stdout);
        const WRITERS: &[(&str, &[&str])] = &[
            ("h264_videotoolbox", &["-allow_sw", "1", "-profile:v", "high"]),
            ("h264_mf", &["-rate_control", "quality", "-quality", "85"]),
            ("libx264", &["-preset", "veryfast", "-profile:v", "high"]),
            ("libopenh264", &[]),
        ];
        WRITERS
            .iter()
            .find(|(n, _)| list.split_whitespace().any(|w| w == *n))
            .copied()
            .ok_or_else(|| Error::invalid("This computer's FFmpeg can't write H.264 videos. Install a full FFmpeg and try again."))
    }
}

/// `file:` keeps FFmpeg from reading a colon or a leading dash in a name as something else.
pub(crate) fn input(path: &Path) -> OsString {
    let mut s = OsString::from("file:");
    s.push(path);
    s
}
