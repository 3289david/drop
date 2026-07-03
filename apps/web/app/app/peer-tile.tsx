"use client";

import { useState, type DragEvent } from "react";
import { DeviceIcon } from "@/components/device-icon";
import type { PeerInfo } from "@/lib/drop-session";

export function PeerTile({
  peer,
  onFilesDropped,
  onOpen,
}: {
  peer: PeerInfo;
  onFilesDropped: (dataTransfer: DataTransfer) => void;
  onOpen: () => void;
}) {
  const [dragOver, setDragOver] = useState(false);

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setDragOver(false);
    onFilesDropped(event.dataTransfer);
  }

  return (
    <button
      onClick={onOpen}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      className={`flex w-full flex-col items-center gap-3 rounded-2xl border p-6 text-center transition-colors ${
        dragOver
          ? "border-primary bg-primary-soft"
          : "border-hairline bg-canvas-card hover:border-ink/25"
      }`}
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-canvas-soft text-ink ring-1 ring-hairline">
        <DeviceIcon type={peer.deviceType} className="h-7 w-7" />
      </div>
      <div>
        <div className="text-[15px] font-medium text-ink">{peer.displayName}</div>
        <div className="mt-0.5 font-mono text-[12px] text-ink-faint">{peer.deviceType}</div>
      </div>
    </button>
  );
}
