"use client";

import Link from "next/link";
import { useState } from "react";
import { LogoMark } from "@/components/icons";
import { DeviceIcon } from "@/components/device-icon";
import { useDropSession } from "@/lib/use-drop-session";
import { collectFilesFromDataTransfer } from "@/lib/collect-files";
import type { DropInput, PeerInfo } from "@/lib/drop-session";
import { PeerTile } from "./peer-tile";
import { SendModal } from "./send-modal";
import { TransferList } from "./transfer-list";

export default function AppPage() {
  const { self, peers, transfers, connectionState, session } = useDropSession();
  const [activePeer, setActivePeer] = useState<PeerInfo | null>(null);

  async function handleDrop(peerId: string, dataTransfer: DataTransfer) {
    const collected = await collectFilesFromDataTransfer(dataTransfer);
    if (collected.length === 0) return;
    const inputs: DropInput[] = collected.map(({ file, relativePath }) => ({
      itemType: "file",
      file,
      name: relativePath,
    }));
    session?.sendDrop(peerId, inputs);
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="flex items-center justify-between border-b border-hairline px-6 py-4">
        <Link href="/" className="flex items-center gap-2 text-ink">
          <LogoMark className="h-6 w-6 text-primary" />
          <span className="text-[16px] font-semibold">Drop</span>
        </Link>
        <div className="flex items-center gap-4">
          <ConnectionBadge state={connectionState} />
          {self && (
            <div className="flex items-center gap-2 rounded-full border border-hairline bg-canvas-card px-3 py-1.5">
              <DeviceIcon type={self.deviceType} className="h-4 w-4 text-ink-mute" />
              <span className="text-[13px] font-medium text-ink">{self.displayName}</span>
              <span className="font-mono text-[11px] text-ink-faint">(you)</span>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-12">
        <h1 className="text-[24px] font-light tracking-[-0.01em] text-ink">Nearby</h1>

        {peers.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-hairline-strong bg-canvas-card px-8 py-16 text-center">
            <p className="text-[15px] text-ink-secondary">No devices nearby yet.</p>
            <p className="mt-1 text-[13px] text-ink-mute">
              Open <span className="font-mono">drop.krl.kr</span> on another device connected to this
              same network — it will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {peers.map((peer) => (
              <PeerTile
                key={peer.id}
                peer={peer}
                onOpen={() => setActivePeer(peer)}
                onFilesDropped={(dataTransfer) => handleDrop(peer.id, dataTransfer)}
              />
            ))}
          </div>
        )}

        <TransferList
          transfers={transfers}
          onRespond={(transferId, accept, alwaysTrust) => session?.respondToTransfer(transferId, accept, alwaysTrust)}
        />
      </main>

      {activePeer && (
        <SendModal
          peer={activePeer}
          onClose={() => setActivePeer(null)}
          onSend={(inputs) => session?.sendDrop(activePeer.id, inputs)}
        />
      )}
    </div>
  );
}

function ConnectionBadge({ state }: { state: "connecting" | "connected" | "disconnected" }) {
  const label = state === "connected" ? "Connected" : state === "connecting" ? "Connecting…" : "Reconnecting…";
  const dotColor = state === "connected" ? "bg-success" : state === "connecting" ? "bg-lemon" : "bg-danger";
  return (
    <div className="flex items-center gap-1.5 font-mono text-[12px] text-ink-mute">
      <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
      {label}
    </div>
  );
}
