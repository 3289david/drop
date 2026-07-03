use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;

#[derive(Debug, Default, Serialize, Deserialize)]
struct TrustFile {
    trusted_ids: HashSet<String>,
}

fn path() -> PathBuf {
    dirs::config_dir()
        .unwrap_or_else(std::env::temp_dir)
        .join("drop-helper")
        .join("trusted.json")
}

/// Persistent set of remote device ids this machine has been told to trust.
/// Backed by a JSON file so trust survives a Helper restart.
pub struct TrustStore {
    inner: Mutex<TrustFile>,
}

impl TrustStore {
    pub fn load() -> Self {
        let file = fs::read_to_string(path())
            .ok()
            .and_then(|raw| serde_json::from_str(&raw).ok())
            .unwrap_or_default();
        Self {
            inner: Mutex::new(file),
        }
    }

    fn persist(&self, file: &TrustFile) {
        if let Some(parent) = path().parent() {
            let _ = fs::create_dir_all(parent);
        }
        if let Ok(serialized) = serde_json::to_string_pretty(file) {
            let _ = fs::write(path(), serialized);
        }
    }

    pub fn list(&self) -> Vec<String> {
        self.inner.lock().unwrap().trusted_ids.iter().cloned().collect()
    }

    pub fn trust(&self, id: String) {
        let mut file = self.inner.lock().unwrap();
        file.trusted_ids.insert(id);
        self.persist(&file);
    }

    pub fn revoke(&self, id: &str) {
        let mut file = self.inner.lock().unwrap();
        file.trusted_ids.remove(id);
        self.persist(&file);
    }
}
