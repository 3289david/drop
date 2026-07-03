import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { WebSocketServer, WebSocket } from "ws";
import { displayNameFromId, deviceTypeFromUserAgent, type DeviceType } from "./names.js";
import { networkKeyFor } from "./network.js";

const CLIENT_ID_PATTERN = /^[a-zA-Z0-9-]{8,64}$/;

/** Trusts the client-supplied id (a UUID persisted in its localStorage) so a
 * device keeps the same identity and display name across reloads. Falls
 * back to a fresh id for malformed/missing input rather than rejecting the
 * connection. */
function resolveClientId(req: import("node:http").IncomingMessage): string {
  const url = new URL(req.url ?? "/", "http://internal");
  const claimed = url.searchParams.get("clientId");
  if (claimed && CLIENT_ID_PATTERN.test(claimed)) return claimed;
  return randomUUID();
}

interface Peer {
  id: string;
  ws: WebSocket;
  displayName: string;
  deviceType: DeviceType;
  alive: boolean;
}

type PeerInfo = Pick<Peer, "id" | "displayName" | "deviceType">;

const PORT = Number(process.env.PORT ?? 39483);
const MAX_MESSAGE_BYTES = 64 * 1024; // signaling payloads (SDP/ICE) are small; files never pass through here

const rooms = new Map<string, Map<string, Peer>>();

const httpServer = createServer((req, res) => {
  if (req.url === "/healthz") {
    const peerCount = [...rooms.values()].reduce((sum, room) => sum + room.size, 0);
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ status: "ok", rooms: rooms.size, peers: peerCount }));
    return;
  }
  res.writeHead(404);
  res.end();
});

const wss = new WebSocketServer({ server: httpServer, maxPayload: MAX_MESSAGE_BYTES });

wss.on("connection", (ws, req) => {
  const networkKey = networkKeyFor(req);
  const peerId = resolveClientId(req);
  const peer: Peer = {
    id: peerId,
    ws,
    displayName: displayNameFromId(peerId),
    deviceType: deviceTypeFromUserAgent(req.headers["user-agent"]),
    alive: true,
  };

  let room = rooms.get(networkKey);
  if (!room) {
    room = new Map();
    rooms.set(networkKey, room);
  }

  // A reloaded tab reconnects with the same clientId — replace the stale
  // socket rather than leaving a dead entry other peers can't reach.
  const previous = room.get(peerId);
  if (previous && previous.ws !== ws) previous.ws.terminate();

  const existingPeers: PeerInfo[] = [...room.values()].filter((p) => p.id !== peerId).map(toPeerInfo);
  room.set(peerId, peer);

  send(ws, { type: "display-name", peerId, displayName: peer.displayName, deviceType: peer.deviceType });
  send(ws, { type: "peers", peers: existingPeers });
  broadcast(room, peerId, { type: "peer-joined", peer: toPeerInfo(peer) });

  ws.on("pong", () => {
    peer.alive = true;
  });

  ws.on("message", (raw) => {
    let message: unknown;
    try {
      message = JSON.parse(raw.toString());
    } catch {
      return;
    }
    handleMessage(room!, peer, message);
  });

  ws.on("close", () => {
    // Only react if this socket is still the registered one for peerId —
    // a superseding reconnect may have already replaced it.
    if (room!.get(peerId) !== peer) return;
    room!.delete(peerId);
    broadcast(room!, peerId, { type: "peer-left", peerId });
    if (room!.size === 0) rooms.delete(networkKey);
  });

  ws.on("error", () => {
    ws.terminate();
  });
});

function handleMessage(room: Map<string, Peer>, from: Peer, message: unknown) {
  if (typeof message !== "object" || message === null) return;
  const { type } = message as { type?: unknown };

  if (type === "signal") {
    const { to, data } = message as { to?: unknown; data?: unknown };
    if (typeof to !== "string") return;
    const target = room.get(to);
    if (!target) return;
    send(target.ws, { type: "signal", from: from.id, data });
  }
}

function broadcast(room: Map<string, Peer>, exceptPeerId: string, message: Record<string, unknown>) {
  for (const peer of room.values()) {
    if (peer.id !== exceptPeerId) send(peer.ws, message);
  }
}

function send(ws: WebSocket, message: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message));
}

function toPeerInfo(peer: Peer): PeerInfo {
  return { id: peer.id, displayName: peer.displayName, deviceType: peer.deviceType };
}

// Drop dead connections (e.g. laptop lid closed, network drop) so peer lists stay accurate.
const heartbeat = setInterval(() => {
  for (const room of rooms.values()) {
    for (const peer of room.values()) {
      if (!peer.alive) {
        peer.ws.terminate();
        continue;
      }
      peer.alive = false;
      peer.ws.ping();
    }
  }
}, 30_000);

httpServer.listen(PORT, () => {
  console.log(`[drop-signaling] listening on :${PORT}`);
});

process.on("SIGTERM", () => {
  clearInterval(heartbeat);
  httpServer.close(() => process.exit(0));
});
