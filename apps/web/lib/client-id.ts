const STORAGE_KEY = "drop:clientId";

/** Stable per-browser identity, persisted in localStorage so a device keeps
 * the same name and trust relationships across reloads. Not tied to any
 * account — it never leaves this browser except as an opaque id used to
 * bucket peers on the signaling server. */
export function getClientId(): string {
  if (typeof window === "undefined") return "server";
  const existing = window.localStorage.getItem(STORAGE_KEY);
  if (existing) return existing;
  const created = crypto.randomUUID();
  window.localStorage.setItem(STORAGE_KEY, created);
  return created;
}
