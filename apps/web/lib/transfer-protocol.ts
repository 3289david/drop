/**
 * Wire protocol for the RTCDataChannel opened between two peers. Control
 * frames are JSON strings; file payloads are raw ArrayBuffer chunks sent
 * immediately after their "meta" frame. Text and link items carry their
 * content inline in "meta" — no binary framing needed for a few bytes of
 * text.
 */

export const CHUNK_SIZE = 16 * 1024; // 16KB — safe across browser SCTP implementations
export const BUFFERED_AMOUNT_LOW_THRESHOLD = 1 * 1024 * 1024; // 1MB

export type ItemType = "file" | "text" | "link";

export interface DropItemMeta {
  itemId: string;
  name: string;
  size: number;
  mime: string;
  itemType: ItemType;
  text?: string; // present only for itemType "text" | "link"
}

export type ControlFrame =
  | { kind: "drop-request"; transferId: string; senderName: string; items: DropItemMeta[] }
  | { kind: "drop-response"; transferId: string; accept: boolean }
  | { kind: "item-meta"; transferId: string; item: DropItemMeta }
  | { kind: "item-complete"; transferId: string; itemId: string }
  | { kind: "drop-complete"; transferId: string };

export function isControlFrame(data: unknown): data is ControlFrame {
  return typeof data === "object" && data !== null && "kind" in data;
}
