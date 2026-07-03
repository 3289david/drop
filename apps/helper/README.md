# Drop — helper (optional)

A small background companion for people who want OS-level extras beyond the
zero-install browser experience: real mDNS LAN discovery and a localhost
API. **Not required** — `drop.krl.kr` works fully without this.

```bash
cargo run --release     # http://127.0.0.1:39482
```

## API

- `GET /health` — `{ status, version }`
- `GET /self` — this device's stable id
- `GET /devices` — live peers discovered via `_drop._tcp` mDNS
- `GET /trusted`, `POST /trusted/:id`, `DELETE /trusted/:id` — trust store
- `GET /events` (WebSocket) — streams device-found/device-lost events

Identity and trust state persist to the OS config directory (e.g.
`~/Library/Application Support/drop-helper` on macOS).
