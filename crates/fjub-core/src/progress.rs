use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

use crate::{Error, Result};

type Callback = dyn Fn(f32, &str) + Send + Sync;

/// Progress reporting + cooperative cancellation handed to every operation.
#[derive(Clone)]
pub struct Progress {
    callback: Arc<Callback>,
    cancelled: Arc<AtomicBool>,
}

impl Progress {
    pub fn new(callback: impl Fn(f32, &str) + Send + Sync + 'static, cancelled: Arc<AtomicBool>) -> Self {
        Self { callback: Arc::new(callback), cancelled }
    }

    /// A progress sink that ignores everything (useful for tests).
    pub fn none() -> Self {
        Self::new(|_, _| {}, Arc::new(AtomicBool::new(false)))
    }

    /// Report progress (0.0 – 1.0) and bail out if the user pressed Cancel.
    pub fn step(&self, fraction: f32, message: &str) -> Result<()> {
        if self.cancelled.load(Ordering::Relaxed) {
            return Err(Error::Cancelled);
        }
        (self.callback)(fraction.clamp(0.0, 1.0), message);
        Ok(())
    }

    /// The stretch of this progress from `from` to `to`, for one step of a longer job.
    pub fn part(&self, from: f32, to: f32) -> Progress {
        let whole = self.callback.clone();
        Self { callback: Arc::new(move |f, m| whole(from + (to - from) * f, m)), cancelled: self.cancelled.clone() }
    }

    /// Progress for item `i` of `n`.
    pub fn item(&self, i: usize, n: usize, message: &str) -> Result<()> {
        self.step(if n == 0 { 1.0 } else { i as f32 / n as f32 }, message)
    }
}
