use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        Path, State,
    },
    response::IntoResponse,
    routing::{delete, get, post},
    Json, Router,
};
use serde::Serialize;
use std::sync::Arc;
use tower_http::cors::{AllowOrigin, CorsLayer};

use crate::discovery::Discovery;
use crate::identity::Identity;
use crate::trust_store::TrustStore;

#[derive(Clone)]
pub struct AppState {
    pub identity: Identity,
    pub discovery: Arc<Discovery>,
    pub trust_store: Arc<TrustStore>,
    pub version: &'static str,
}

pub fn router(state: AppState) -> Router {
    Router::new()
        .route("/health", get(health))
        .route("/self", get(self_info))
        .route("/devices", get(devices))
        .route("/trusted", get(trusted))
        .route("/trusted/:id", post(trust_device))
        .route("/trusted/:id", delete(revoke_device))
        .route("/events", get(events_ws))
        .with_state(state)
        // The Helper only ever talks to drop.krl.kr running in the user's own
        // browser on this machine, so CORS is scoped to that origin family
        // rather than left wide open.
        .layer(CorsLayer::new().allow_origin(AllowOrigin::predicate(
            |origin, _| {
                origin
                    .to_str()
                    .map(|o| o.ends_with("://drop.krl.kr") || o.starts_with("http://localhost"))
                    .unwrap_or(false)
            },
        )))
}

#[derive(Serialize)]
struct HealthResponse {
    status: &'static str,
    version: &'static str,
}

async fn health(State(state): State<AppState>) -> Json<HealthResponse> {
    Json(HealthResponse { status: "ok", version: state.version })
}

#[derive(Serialize)]
struct SelfResponse {
    id: String,
    version: &'static str,
}

async fn self_info(State(state): State<AppState>) -> Json<SelfResponse> {
    Json(SelfResponse { id: state.identity.id, version: state.version })
}

async fn devices(State(state): State<AppState>) -> Json<Vec<crate::discovery::PeerDevice>> {
    Json(state.discovery.peers_snapshot())
}

async fn trusted(State(state): State<AppState>) -> Json<Vec<String>> {
    Json(state.trust_store.list())
}

async fn trust_device(State(state): State<AppState>, Path(id): Path<String>) -> impl IntoResponse {
    state.trust_store.trust(id);
    Json(state.trust_store.list())
}

async fn revoke_device(State(state): State<AppState>, Path(id): Path<String>) -> impl IntoResponse {
    state.trust_store.revoke(&id);
    Json(state.trust_store.list())
}

async fn events_ws(ws: WebSocketUpgrade, State(state): State<AppState>) -> impl IntoResponse {
    ws.on_upgrade(move |socket| handle_events_socket(socket, state))
}

async fn handle_events_socket(mut socket: WebSocket, state: AppState) {
    let mut rx = state.discovery.subscribe();
    for device in state.discovery.peers_snapshot() {
        let event = crate::discovery::DiscoveryEvent::DeviceFound { device };
        if socket.send(Message::Text(serde_json::to_string(&event).unwrap_or_default())).await.is_err() {
            return;
        }
    }
    while let Ok(event) = rx.recv().await {
        let payload = serde_json::to_string(&event).unwrap_or_default();
        if socket.send(Message::Text(payload)).await.is_err() {
            break;
        }
    }
}
