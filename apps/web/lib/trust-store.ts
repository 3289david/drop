const STORAGE_KEY = "drop:trustedPeers";

function readAll(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function isTrusted(peerId: string): boolean {
  return readAll().includes(peerId);
}

export function trustPeer(peerId: string): void {
  const current = readAll();
  if (current.includes(peerId)) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...current, peerId]));
}

export function revokeTrust(peerId: string): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(readAll().filter((id) => id !== peerId)));
}
