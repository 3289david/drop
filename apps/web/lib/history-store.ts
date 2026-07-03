export interface HistoryEntry {
  id: string;
  direction: "sent" | "received";
  name: string;
  size: number;
  peerName: string;
  completedAt: number;
}

const STORAGE_KEY = "drop:history";
const MAX_ENTRIES = 30;

export function readHistory(): HistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function appendHistory(entry: HistoryEntry): HistoryEntry[] {
  const next = [entry, ...readHistory()].slice(0, MAX_ENTRIES);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function clearHistory(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}
