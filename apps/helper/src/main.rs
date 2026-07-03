mod api;
mod discovery;
mod identity;
mod trust_store;

use std::sync::Arc;

const PORT: u16 = 39482;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    tracing_subscriber::fmt::init();

    let identity = identity::load_or_create();
    let hostname = hostname::get()
        .ok()
        .and_then(|h| h.into_string().ok())
        .unwrap_or_else(|| "Drop Device".to_string());

    tracing::info!("drop-helper starting: id={}, host={}", identity.id, hostname);

    let discovery = discovery::start(identity.id.clone(), hostname, PORT)?;
    let trust_store = Arc::new(trust_store::TrustStore::load());

    let state = api::AppState {
        identity,
        discovery,
        trust_store,
        version: env!("CARGO_PKG_VERSION"),
    };
    let app = api::router(state);

    let listener = tokio::net::TcpListener::bind(("127.0.0.1", PORT)).await?;
    tracing::info!("localhost API listening on http://127.0.0.1:{PORT}");

    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await?;

    Ok(())
}

async fn shutdown_signal() {
    let _ = tokio::signal::ctrl_c().await;
    tracing::info!("shutting down");
}
