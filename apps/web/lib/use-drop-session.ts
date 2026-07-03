"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { DropSession, type Snapshot } from "./drop-session";

const EMPTY_SNAPSHOT: Snapshot = { self: null, peers: [], transfers: [], connectionState: "connecting" };

export function useDropSession() {
  const [session] = useState<DropSession | null>(() => (typeof window !== "undefined" ? new DropSession() : null));

  const snapshot = useSyncExternalStore(
    (onStoreChange) => {
      if (!session) return () => {};
      session.addEventListener("change", onStoreChange);
      return () => session.removeEventListener("change", onStoreChange);
    },
    () => session?.getSnapshot() ?? EMPTY_SNAPSHOT,
    () => EMPTY_SNAPSHOT,
  );

  useEffect(() => {
    session?.connect();
    return () => session?.disconnect();
  }, [session]);

  return { ...snapshot, session };
}
