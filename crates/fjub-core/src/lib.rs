//! Core processing engine for Fam Jam Utility Bam.
//!
//! Everything here runs locally and never touches the network. Every operation
//! writes to a *new* file and never modifies its inputs.

pub mod calendar;
pub mod error;
pub mod paths;
pub mod pdf;
pub mod photo;
pub mod progress;
pub mod ranges;
pub mod video;

#[cfg(test)]
mod scenarios;

pub use error::{Error, Result};
pub use progress::Progress;
