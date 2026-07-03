import { getClientId } from "./client-id";
import { getIceServers, getSignalingUrl } from "./signaling-config";
import { isTrusted, trustPeer } from "./trust-store";
import { appendHistory } from "./history-store";
import {
  CHUNK_SIZE,
  BUFFERED_AMOUNT_LOW_THRESHOLD,
  type ControlFrame,
  type DropItemMeta,
  type ItemType,
  isControlFrame,
} from "./transfer-protocol";

export interface SelfInfo {
  id: string;
  displayName: string;
  deviceType: string;
}

export type PeerInfo = SelfInfo;

export type ConnectionState = "connecting" | "connected" | "disconnected";
export type TransferStatus = "awaiting-approval" | "sending" | "receiving" | "done" | "declined" | "failed";

export interface TransferItemState extends DropItemMeta {
  receivedBytes: number;
  blobUrl?: string;
}

export interface TransferRecord {
  id: string;
  peerId: string;
  peerName: string;
  direction: "outgoing" | "incoming";
  status: TransferStatus;
  items: TransferItemState[];
  bytesTotal: number;
  bytesDone: number;
  startedAt: number;
  completedAt?: number;
  error?: string;
}

export interface DropInput {
  itemType: ItemType;
  file?: File;
  text?: string;
  name: string;
}

interface ReceivingState {
  transferId: string;
  itemId: string | null;
  chunks: ArrayBuffer[];
}

export interface Snapshot {
  self: SelfInfo | null;
  peers: PeerInfo[];
  transfers: TransferRecord[];
  connectionState: ConnectionState;
}

type PendingResponse = { resolve: (accept: boolean) => void };

/**
 * Owns the signaling WebSocket and one RTCPeerConnection per remote peer.
 * Emits "change" whenever self/peers/transfers state updates; consumers
 * read getSnapshot() for a stable, React-friendly snapshot.
 */
export class DropSession extends EventTarget {
  private clientId = getClientId();
  private ws: WebSocket | null = null;
  private connectionState: ConnectionState = "connecting";
  private self: SelfInfo | null = null;
  private peers = new Map<string, PeerInfo>();
  private connections = new Map<string, RTCPeerConnection>();
  private channels = new Map<string, RTCDataChannel>();
  private pendingCandidates = new Map<string, RTCIceCandidateInit[]>();
  private transfers = new Map<string, TransferRecord>();
  private pendingResponses = new Map<string, PendingResponse>();
  private receiving = new Map<string, ReceivingState>();
  private sendQueues = new Map<string, Promise<void>>();
  private reconnectDelay = 1000;
  private reconnectTimer: number | undefined;
  private snapshot: Snapshot;

  constructor() {
    super();
    this.snapshot = { self: null, peers: [], transfers: [], connectionState: "connecting" };
  }

  connect() {
    if (this.ws) return;
    const ws = new WebSocket(getSignalingUrl(this.clientId));
    this.ws = ws;
    ws.onopen = () => {
      this.connectionState = "connected";
      this.reconnectDelay = 1000;
      this.emitChange();
    };
    ws.onmessage = (event) => {
      try {
        this.handleSignalingMessage(JSON.parse(event.data));
      } catch {
        // ignore malformed frames
      }
    };
    ws.onclose = () => {
      this.ws = null;
      this.connectionState = "disconnected";
      this.emitChange();
      this.scheduleReconnect();
    };
    ws.onerror = () => ws.close();
  }

  disconnect() {
    window.clearTimeout(this.reconnectTimer);
    this.ws?.close();
    this.ws = null;
    for (const pc of this.connections.values()) pc.close();
    this.connections.clear();
    this.channels.clear();
  }

  getSnapshot = (): Snapshot => this.snapshot;

  private scheduleReconnect() {
    window.clearTimeout(this.reconnectTimer);
    this.reconnectTimer = window.setTimeout(() => this.connect(), this.reconnectDelay);
    this.reconnectDelay = Math.min(this.reconnectDelay * 1.6, 15_000);
  }

  private handleSignalingMessage(msg: Record<string, unknown>) {
    switch (msg.type) {
      case "display-name": {
        this.self = {
          id: msg.peerId as string,
          displayName: msg.displayName as string,
          deviceType: msg.deviceType as string,
        };
        this.emitChange();
        break;
      }
      case "peers": {
        this.peers = new Map((msg.peers as PeerInfo[]).map((p) => [p.id, p]));
        this.emitChange();
        break;
      }
      case "peer-joined": {
        const peer = msg.peer as PeerInfo;
        this.peers.set(peer.id, peer);
        this.emitChange();
        break;
      }
      case "peer-left": {
        const peerId = msg.peerId as string;
        this.peers.delete(peerId);
        this.teardownConnection(peerId, "peer disconnected");
        this.emitChange();
        break;
      }
      case "signal": {
        this.handlePeerSignal(msg.from as string, msg.data as Record<string, unknown>).catch((err) => {
          // Simultaneous offers from both sides (glare) can reject a
          // setRemoteDescription call; harmless — the other direction's
          // negotiation still completes.
          console.warn("[drop] signal handling failed", err);
        });
        break;
      }
    }
  }

  private sendSignal(to: string, data: Record<string, unknown>) {
    this.ws?.send(JSON.stringify({ type: "signal", to, data }));
  }

  private getOrCreateConnection(peerId: string, isOfferer: boolean): RTCPeerConnection {
    const existing = this.connections.get(peerId);
    if (existing) return existing;

    const pc = new RTCPeerConnection({ iceServers: getIceServers() });
    pc.onicecandidate = (event) => {
      if (event.candidate) this.sendSignal(peerId, { kind: "ice-candidate", candidate: event.candidate.toJSON() });
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed" || pc.connectionState === "closed") {
        this.teardownConnection(peerId, "connection lost");
      }
    };
    if (isOfferer) {
      const channel = pc.createDataChannel("drop", { ordered: true });
      this.setupChannel(peerId, channel);
    } else {
      pc.ondatachannel = (event) => this.setupChannel(peerId, event.channel);
    }
    this.connections.set(peerId, pc);
    return pc;
  }

  private setupChannel(peerId: string, channel: RTCDataChannel) {
    channel.binaryType = "arraybuffer";
    channel.bufferedAmountLowThreshold = BUFFERED_AMOUNT_LOW_THRESHOLD;
    this.channels.set(peerId, channel);
    channel.onmessage = (event) => this.handleChannelMessage(peerId, event.data);
    channel.onclose = () => this.channels.delete(peerId);
  }

  private async handlePeerSignal(from: string, data: Record<string, unknown>) {
    if (data.kind === "offer") {
      const pc = this.getOrCreateConnection(from, false);
      await pc.setRemoteDescription(new RTCSessionDescription(data.sdp as RTCSessionDescriptionInit));
      await this.flushPendingCandidates(from, pc);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      this.sendSignal(from, { kind: "answer", sdp: pc.localDescription });
    } else if (data.kind === "answer") {
      const pc = this.connections.get(from);
      if (!pc) return;
      await pc.setRemoteDescription(new RTCSessionDescription(data.sdp as RTCSessionDescriptionInit));
      await this.flushPendingCandidates(from, pc);
    } else if (data.kind === "ice-candidate") {
      const pc = this.connections.get(from);
      const candidate = data.candidate as RTCIceCandidateInit;
      if (pc && pc.remoteDescription) {
        await pc.addIceCandidate(candidate);
      } else {
        const queued = this.pendingCandidates.get(from) ?? [];
        queued.push(candidate);
        this.pendingCandidates.set(from, queued);
      }
    }
  }

  private async flushPendingCandidates(peerId: string, pc: RTCPeerConnection) {
    const queued = this.pendingCandidates.get(peerId);
    if (!queued) return;
    this.pendingCandidates.delete(peerId);
    for (const candidate of queued) {
      await pc.addIceCandidate(candidate);
    }
  }

  private async ensureOpenChannel(peerId: string): Promise<RTCDataChannel> {
    const existing = this.channels.get(peerId);
    if (existing && existing.readyState === "open") return existing;

    const pc = this.getOrCreateConnection(peerId, true);
    if (!pc.localDescription) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      this.sendSignal(peerId, { kind: "offer", sdp: pc.localDescription });
    }

    return new Promise((resolve, reject) => {
      let settled = false;
      const timeout = window.setTimeout(() => {
        settled = true;
        reject(new Error("Connection timed out"));
      }, 20_000);
      const settle = (channel: RTCDataChannel) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeout);
        resolve(channel);
      };
      const check = () => {
        if (settled) return;
        const channel = this.channels.get(peerId);
        if (channel && channel.readyState === "open") {
          settle(channel);
        } else if (channel) {
          channel.addEventListener("open", () => settle(channel), { once: true });
        } else {
          window.setTimeout(check, 100);
        }
      };
      check();
    });
  }

  /** Queues sends per-peer so two drops to the same device never interleave on one channel. */
  sendDrop(peerId: string, inputs: DropInput[]): Promise<void> {
    const run = () => this.performSend(peerId, inputs);
    const queued = (this.sendQueues.get(peerId) ?? Promise.resolve()).then(run, run);
    this.sendQueues.set(peerId, queued);
    return queued;
  }

  private async performSend(peerId: string, inputs: DropInput[]) {
    const transferId = crypto.randomUUID();
    const items: TransferItemState[] = inputs.map((input) => ({
      itemId: crypto.randomUUID(),
      name: input.name,
      size: input.file?.size ?? new Blob([input.text ?? ""]).size,
      mime: input.file?.type || "text/plain",
      itemType: input.itemType,
      text: input.text,
      receivedBytes: 0,
    }));

    const record: TransferRecord = {
      id: transferId,
      peerId,
      peerName: this.peers.get(peerId)?.displayName ?? "Device",
      direction: "outgoing",
      status: "sending",
      items,
      bytesTotal: items.reduce((sum, item) => sum + item.size, 0),
      bytesDone: 0,
      startedAt: Date.now(),
    };
    this.transfers.set(transferId, record);
    this.emitChange();

    try {
      const channel = await this.ensureOpenChannel(peerId);
      const requestFrame: ControlFrame = {
        kind: "drop-request",
        transferId,
        senderName: this.self?.displayName ?? "Device",
        items: items.map(stripRuntimeFields),
      };
      channel.send(JSON.stringify(requestFrame));

      const accepted = await this.awaitResponse(transferId);
      if (!accepted) {
        record.status = "declined";
        this.emitChange();
        return;
      }

      for (const [index, input] of inputs.entries()) {
        const item = items[index];
        const metaFrame: ControlFrame = { kind: "item-meta", transferId, item: stripRuntimeFields(item) };
        channel.send(JSON.stringify(metaFrame));

        if (input.file) {
          await this.streamFile(channel, input.file, (sentBytes) => {
            record.bytesDone += sentBytes;
            this.emitChange(false);
          });
        } else {
          record.bytesDone += item.size;
        }

        const completeFrame: ControlFrame = { kind: "item-complete", transferId, itemId: item.itemId };
        channel.send(JSON.stringify(completeFrame));
        this.emitChange();
      }

      channel.send(JSON.stringify({ kind: "drop-complete", transferId } satisfies ControlFrame));
      record.status = "done";
      record.completedAt = Date.now();
      this.emitChange();

      for (const item of items) {
        appendHistory({
          id: item.itemId,
          direction: "sent",
          name: item.name,
          size: item.size,
          peerName: record.peerName,
          completedAt: Date.now(),
        });
      }
    } catch (err) {
      record.status = "failed";
      record.error = err instanceof Error ? err.message : "Transfer failed";
      this.emitChange();
    }
  }

  private async streamFile(channel: RTCDataChannel, file: File, onProgress: (sentBytes: number) => void) {
    let offset = 0;
    while (offset < file.size) {
      const slice = file.slice(offset, offset + CHUNK_SIZE);
      const buffer = await slice.arrayBuffer();
      await this.waitForBufferedAmountLow(channel);
      channel.send(buffer);
      offset += buffer.byteLength;
      onProgress(buffer.byteLength);
    }
  }

  private waitForBufferedAmountLow(channel: RTCDataChannel): Promise<void> {
    if (channel.bufferedAmount <= BUFFERED_AMOUNT_LOW_THRESHOLD) return Promise.resolve();
    return new Promise((resolve) => {
      channel.addEventListener("bufferedamountlow", () => resolve(), { once: true });
    });
  }

  private awaitResponse(transferId: string): Promise<boolean> {
    return new Promise((resolve) => {
      this.pendingResponses.set(transferId, { resolve });
    });
  }

  /** Called by the UI when the person approves or declines an incoming drop. */
  respondToTransfer(transferId: string, accept: boolean, alwaysTrust = false) {
    const record = this.transfers.get(transferId);
    if (!record) return;
    const channel = this.channels.get(record.peerId);
    channel?.send(JSON.stringify({ kind: "drop-response", transferId, accept } satisfies ControlFrame));
    record.status = accept ? "receiving" : "declined";
    if (accept && alwaysTrust) trustPeer(record.peerId);
    this.emitChange();
  }

  private handleChannelMessage(peerId: string, data: string | ArrayBuffer) {
    if (typeof data === "string") {
      let frame: unknown;
      try {
        frame = JSON.parse(data);
      } catch {
        return;
      }
      if (isControlFrame(frame)) this.handleControlFrame(peerId, frame);
      return;
    }
    this.handleBinaryChunk(peerId, data);
  }

  private handleControlFrame(peerId: string, frame: ControlFrame) {
    switch (frame.kind) {
      case "drop-request": {
        const items: TransferItemState[] = frame.items.map((item) => ({ ...item, receivedBytes: 0 }));
        const record: TransferRecord = {
          id: frame.transferId,
          peerId,
          peerName: frame.senderName,
          direction: "incoming",
          status: "awaiting-approval",
          items,
          bytesTotal: items.reduce((sum, item) => sum + item.size, 0),
          bytesDone: 0,
          startedAt: Date.now(),
        };
        this.transfers.set(frame.transferId, record);
        this.emitChange();
        if (isTrusted(peerId)) this.respondToTransfer(frame.transferId, true);
        break;
      }
      case "drop-response": {
        this.pendingResponses.get(frame.transferId)?.resolve(frame.accept);
        this.pendingResponses.delete(frame.transferId);
        break;
      }
      case "item-meta": {
        this.receiving.set(peerId, { transferId: frame.transferId, itemId: frame.item.itemId, chunks: [] });
        const record = this.transfers.get(frame.transferId);
        if (record && frame.item.itemType !== "file") {
          const item = record.items.find((i) => i.itemId === frame.item.itemId);
          if (item) item.receivedBytes = item.size;
          record.bytesDone += frame.item.size;
          this.emitChange();
        }
        break;
      }
      case "item-complete": {
        const state = this.receiving.get(peerId);
        const record = this.transfers.get(frame.transferId);
        if (state && record && state.itemId === frame.itemId) {
          const item = record.items.find((i) => i.itemId === frame.itemId);
          if (item && state.chunks.length > 0) {
            const blob = new Blob(state.chunks, { type: item.mime || "application/octet-stream" });
            item.blobUrl = URL.createObjectURL(blob);
          }
          this.receiving.delete(peerId);
          this.emitChange();
        }
        break;
      }
      case "drop-complete": {
        const record = this.transfers.get(frame.transferId);
        if (record) {
          record.status = "done";
          record.completedAt = Date.now();
          this.emitChange();
          for (const item of record.items) {
            appendHistory({
              id: item.itemId,
              direction: "received",
              name: item.name,
              size: item.size,
              peerName: record.peerName,
              completedAt: Date.now(),
            });
          }
        }
        break;
      }
    }
  }

  private handleBinaryChunk(peerId: string, chunk: ArrayBuffer) {
    const state = this.receiving.get(peerId);
    if (!state || !state.itemId) return;
    state.chunks.push(chunk);

    const record = this.transfers.get(state.transferId);
    const item = record?.items.find((i) => i.itemId === state.itemId);
    if (record && item) {
      item.receivedBytes += chunk.byteLength;
      record.bytesDone += chunk.byteLength;
      this.emitChange(false);
    }
  }

  private teardownConnection(peerId: string, reason: string) {
    this.connections.get(peerId)?.close();
    this.connections.delete(peerId);
    this.channels.delete(peerId);
    this.pendingCandidates.delete(peerId);
    this.receiving.delete(peerId);
    for (const record of this.transfers.values()) {
      if (record.peerId === peerId && (record.status === "sending" || record.status === "receiving" || record.status === "awaiting-approval")) {
        record.status = "failed";
        record.error = reason;
      }
    }
  }

  private emitTimer: number | undefined;

  /** Discrete state transitions (join/leave, status changes) flush immediately;
   * high-frequency progress ticks (per chunk) are coalesced to ~8/sec so a large
   * transfer doesn't flood React with a re-render per 16KB chunk. */
  private emitChange(immediate = true) {
    if (immediate) {
      window.clearTimeout(this.emitTimer);
      this.emitTimer = undefined;
      this.flushSnapshot();
      return;
    }
    if (this.emitTimer !== undefined) return;
    this.emitTimer = window.setTimeout(() => {
      this.emitTimer = undefined;
      this.flushSnapshot();
    }, 120);
  }

  private flushSnapshot() {
    this.snapshot = {
      self: this.self,
      peers: [...this.peers.values()],
      transfers: [...this.transfers.values()].sort((a, b) => b.startedAt - a.startedAt),
      connectionState: this.connectionState,
    };
    this.dispatchEvent(new Event("change"));
  }
}

function stripRuntimeFields(item: TransferItemState): DropItemMeta {
  const { itemId, name, size, mime, itemType, text } = item;
  return { itemId, name, size, mime, itemType, text };
}
