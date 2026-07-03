use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Identity {
    pub id: String,
}

fn config_dir() -> PathBuf {
    dirs::config_dir()
        .unwrap_or_else(std::env::temp_dir)
        .join("drop-helper")
}

fn identity_path() -> PathBuf {
    config_dir().join("identity.json")
}

/// Loads this machine's stable Drop identity, creating one on first run.
/// Persisting it means the device keeps the same id (and therefore the same
/// trust relationships) across restarts.
pub fn load_or_create() -> Identity {
    let path = identity_path();
    if let Ok(raw) = fs::read_to_string(&path) {
        if let Ok(identity) = serde_json::from_str::<Identity>(&raw) {
            return identity;
        }
    }

    let identity = Identity {
        id: Uuid::new_v4().to_string(),
    };
    if let Err(err) = fs::create_dir_all(config_dir()) {
        tracing::warn!("could not create config dir: {err}");
    }
    if let Ok(serialized) = serde_json::to_string_pretty(&identity) {
        if let Err(err) = fs::write(&path, serialized) {
            tracing::warn!("could not persist identity: {err}");
        }
    }
    identity
}
