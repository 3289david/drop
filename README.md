# Drop

Instant, peer-to-peer file sharing. Open `drop.krl.kr` on two devices on the
same network and they find each other automatically — no account, no QR
code, no room code, no install required for the core transfer.

**Open. Drop. Done.**

## How it works

```
apps/web         Next.js marketing site + the /app transfer UI
apps/signaling   WebSocket server that groups browsers by network and
                 relays WebRTC SDP/ICE messages (never sees file bytes)
apps/helper      Optional Rust companion: real mDNS LAN discovery +
                 localhost API, for OS-level extras. Not required — the
                 core experience works with zero installation.
```

Two browsers on the same network connect to `apps/signaling` over a
WebSocket. The server buckets them into the same "room" by IP (devices
behind the same router share one public IP) and tells each browser about
the other. From there the browsers negotiate a direct `RTCPeerConnection`
and stream files over an encrypted `RTCDataChannel` — signaling never
touches file content.

## Local development

Requires Node 20+ and (for the optional Helper) a recent Rust toolchain.

```bash
# 1. signaling server
cd apps/signaling
npm install
npm run dev            # ws://localhost:39483

# 2. web app (separate terminal)
cd apps/web
npm install
npm run dev             # http://localhost:3000, reads .env.local for
                         # NEXT_PUBLIC_SIGNALING_URL

# 3. optional Helper (separate terminal)
cd apps/helper
cargo run --release     # http://127.0.0.1:39482
```

Open `http://localhost:3000/app` in two browser tabs (or two devices on the
same LAN pointed at your machine's IP) to see live peer discovery and send
a real file between them.

## Deploying to a VPS

The repo ships a `docker-compose.yml` that runs `web`, `signaling`, and an
`nginx` reverse proxy terminating TLS via Let's Encrypt.

```bash
# on the VPS, with drop.krl.kr's DNS A record already pointing at it
git clone https://github.com/danwoo1234/drop.git
cd drop

# 1. bootstrap: bring nginx up HTTP-only so certbot can complete its
#    challenge (no certificate exists yet, so the full TLS config can't load)
cp deploy/nginx.bootstrap.conf deploy/nginx.conf
docker compose up -d nginx
docker compose run --rm certbot certonly \
  --webroot -w /var/www/certbot -d drop.krl.kr

# 2. restore the real HTTPS config (committed in git) and bring everything up
git checkout -- deploy/nginx.conf
docker compose up -d --build
```

`certbot` renews automatically in the background (checks every 12h, no-ops
until renewal is due).

### Environment

`NEXT_PUBLIC_SIGNALING_URL` and `NEXT_PUBLIC_STUN_URLS` are baked in at
build time via `docker-compose.yml`'s `build.args` — edit those if the
signaling path or STUN servers change.

## Security model

- Files never pass through any server — only SDP/ICE handshake messages do.
- WebRTC data channels are encrypted with DTLS.
- Peers are grouped by network; nothing is broadcast publicly.
- Trust ("always allow this device") is stored per-browser in
  `localStorage`, keyed to a stable client id generated on first visit.

## License

MIT
