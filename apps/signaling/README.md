# Drop — signaling

WebSocket server that groups browser clients by network and relays WebRTC
SDP/ICE messages between them. Never sees file bytes. See the [repo root
README](../../README.md) for the full architecture.

```bash
npm install
npm run dev     # ws://localhost:39483
npm run build
npm start       # runs the built dist/server.js
```

`GET /healthz` returns `{ status, rooms, peers }` for basic liveness checks.
