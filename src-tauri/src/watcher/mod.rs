use std::path::Path;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use notify::{Event, RecommendedWatcher, RecursiveMode, Result as NotifyResult, Watcher};
use serde::Serialize;
use tauri::{AppHandle, Emitter};

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceChangedPayload {
    pub root_path: String,
    pub reason: String,
    pub at_ms: u64,
}

/// Manages a single debounced OS filesystem watcher for the connected root folder.
/// Enables live 2-way sync whenever files/folders are added, edited, renamed, or deleted outside the app.
pub struct WatcherState {
    inner: Mutex<Option<(String, RecommendedWatcher)>>,
}

impl WatcherState {
    pub fn new() -> Self {
        Self {
            inner: Mutex::new(None),
        }
    }

    pub fn watch_root(&self, app: AppHandle, root: &Path) -> Result<(), String> {
        let root_str = root.to_string_lossy().to_string();
        let mut guard = self.inner.lock().map_err(|_| "Watcher lock poisoned".to_string())?;
        if let Some((ref current, _)) = *guard {
            if current == &root_str {
                return Ok(());
            }
        }

        let last_emit = Arc::new(AtomicU64::new(0));
        let root_for_cb = root_str.clone();
        let app_for_cb = app.clone();

        let mut watcher = notify::recommended_watcher(move |res: NotifyResult<Event>| {
            let Ok(event) = res else { return };
            // Ignore atomic temp write artifacts & pure access events
            if matches!(event.kind, notify::EventKind::Access(_)) {
                return;
            }
            let meaningful = event.paths.iter().any(|p| {
                let name = p.file_name().and_then(|s| s.to_str()).unwrap_or("");
                !name.ends_with(".tmp") && !name.starts_with('.')
            });
            if !meaningful {
                return;
            }
            let now_ms = SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .unwrap_or(Duration::ZERO)
                .as_millis() as u64;
            let prev = last_emit.load(Ordering::Relaxed);
            if now_ms.saturating_sub(prev) < 350 {
                return;
            }
            last_emit.store(now_ms, Ordering::Relaxed);
            let payload = WorkspaceChangedPayload {
                root_path: root_for_cb.clone(),
                reason: format!("{:?}", event.kind),
                at_ms: now_ms,
            };
            let _ = app_for_cb.emit("workspace-changed", payload);
        })
        .map_err(|e| format!("Failed creating filesystem watcher: {e}"))?;

        watcher
            .watch(root, RecursiveMode::Recursive)
            .map_err(|e| format!("Failed watching root folder '{root_str}': {e}"))?;

        *guard = Some((root_str, watcher));
        Ok(())
    }
}
