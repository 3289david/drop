use mdns_sd::{ServiceDaemon, ServiceEvent, ServiceInfo};
use serde::Serialize;
use std::collections::HashMap;
use std::sync::{Arc, RwLock};
use tokio::sync::broadcast;

const SERVICE_TYPE: &str = "_drop._tcp.local.";

#[derive(Debug, Clone, Serialize)]
pub struct PeerDevice {
    pub id: String,
    pub name: String,
    pub platform: String,
    pub host: String,
    pub port: u16,
}

#[derive(Debug, Clone, Serialize)]
#[serde(tag = "type", rename_all = "kebab-case")]
pub enum DiscoveryEvent {
    DeviceFound { device: PeerDevice },
    DeviceLost { id: String },
}

pub struct Discovery {
    daemon: ServiceDaemon,
    peers: Arc<RwLock<HashMap<String, PeerDevice>>>,
    events: broadcast::Sender<DiscoveryEvent>,
}

impl Discovery {
    pub fn peers_snapshot(&self) -> Vec<PeerDevice> {
        self.peers.read().unwrap().values().cloned().collect()
    }

    pub fn subscribe(&self) -> broadcast::Receiver<DiscoveryEvent> {
        self.events.subscribe()
    }
}

/// Advertises this machine on the LAN as a `_drop._tcp` service and browses
/// for other instances, keeping a live peer table in sync with real mDNS
/// traffic (no simulated/static device list).
pub fn start(self_id: String, self_name: String, port: u16) -> anyhow::Result<Arc<Discovery>> {
    let daemon = ServiceDaemon::new()?;

    let platform = current_platform();
    let mut properties = HashMap::new();
    properties.insert("id".to_string(), self_id.clone());
    properties.insert("platform".to_string(), platform.clone());

    let host_ip = local_ip_address::local_ip()
        .map(|ip| ip.to_string())
        .unwrap_or_else(|_| "0.0.0.0".to_string());
    let hostname = format!("{self_name}.local.");

    let service_info = ServiceInfo::new(
        SERVICE_TYPE,
        &self_id,
        &hostname,
        host_ip.as_str(),
        port,
        Some(properties),
    )?;
    daemon.register(service_info)?;

    let peers: Arc<RwLock<HashMap<String, PeerDevice>>> = Arc::new(RwLock::new(HashMap::new()));
    let (tx, _rx) = broadcast::channel(64);

    let receiver = daemon.browse(SERVICE_TYPE)?;
    let peers_for_task = peers.clone();
    let tx_for_task = tx.clone();
    let self_id_for_task = self_id.clone();

    tokio::spawn(async move {
        while let Ok(event) = receiver.recv_async().await {
            match event {
                ServiceEvent::ServiceResolved(info) => {
                    if let Some(device) = peer_from_info(&info) {
                        if device.id == self_id_for_task {
                            continue; // don't list ourselves as a nearby peer
                        }
                        peers_for_task.write().unwrap().insert(device.id.clone(), device.clone());
                        let _ = tx_for_task.send(DiscoveryEvent::DeviceFound { device });
                    }
                }
                ServiceEvent::ServiceRemoved(_type, fullname) => {
                    let removed_id = fullname
                        .strip_suffix(&format!(".{SERVICE_TYPE}"))
                        .unwrap_or(&fullname)
                        .to_string();
                    if peers_for_task.write().unwrap().remove(&removed_id).is_some() {
                        let _ = tx_for_task.send(DiscoveryEvent::DeviceLost { id: removed_id });
                    }
                }
                _ => {}
            }
        }
    });

    Ok(Arc::new(Discovery { daemon, peers, events: tx }))
}

impl Drop for Discovery {
    fn drop(&mut self) {
        let _ = self.daemon.shutdown();
    }
}

fn peer_from_info(info: &ServiceInfo) -> Option<PeerDevice> {
    let props = info.get_properties();
    let id = props.get_property_val_str("id")?.to_string();
    let platform = props
        .get_property_val_str("platform")
        .unwrap_or("desktop")
        .to_string();
    let host = info.get_hostname().trim_end_matches('.').to_string();
    Some(PeerDevice {
        id,
        name: info.get_fullname().split('.').next().unwrap_or("Device").to_string(),
        platform,
        host,
        port: info.get_port(),
    })
}

fn current_platform() -> String {
    #[cfg(target_os = "macos")]
    return "mac".to_string();
    #[cfg(target_os = "windows")]
    return "windows".to_string();
    #[cfg(target_os = "linux")]
    return "linux".to_string();
    #[cfg(not(any(target_os = "macos", target_os = "windows", target_os = "linux")))]
    return "desktop".to_string();
}
