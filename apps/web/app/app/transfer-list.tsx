"use client";

import { useEffect, useState } from "react";
import { formatBytes } from "@/lib/format";
import { IconCheck, IconFile, IconX } from "@/components/icons";
import type { TransferRecord } from "@/lib/drop-session";

/** Ticks every `intervalMs` so speed/elapsed-time displays stay live without
 * calling the impure Date.now() directly during render. */
function useNow(intervalMs: number) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

const STATUS_LABEL: Record<TransferRecord["status"], string> = {
  "awaiting-approval": "Waiting for approval",
  sending: "Sending",
  receiving: "Receiving",
  done: "Complete",
  declined: "Declined",
  failed: "Failed",
};

export function TransferList({
  transfers,
  onRespond,
}: {
  transfers: TransferRecord[];
  onRespond: (transferId: string, accept: boolean, alwaysTrust: boolean) => void;
}) {
  if (transfers.length === 0) return null;

  return (
    <div className="mt-10 space-y-3">
      <h2 className="text-[13px] font-mono uppercase tracking-[0.08em] text-ink-faint">Transfers</h2>
      {transfers.map((transfer) => (
        <TransferCard key={transfer.id} transfer={transfer} onRespond={onRespond} />
      ))}
    </div>
  );
}

function TransferCard({
  transfer,
  onRespond,
}: {
  transfer: TransferRecord;
  onRespond: (transferId: string, accept: boolean, alwaysTrust: boolean) => void;
}) {
  const [alwaysTrust, setAlwaysTrust] = useState(false);
  const progress = transfer.bytesTotal > 0 ? Math.min(1, transfer.bytesDone / transfer.bytesTotal) : 1;
  const isActive = transfer.status === "sending" || transfer.status === "receiving";
  const now = useNow(isActive ? 500 : 60_000);
  const elapsedSeconds = now !== null ? (now - transfer.startedAt) / 1000 : 0;
  const speed = elapsedSeconds > 0.2 ? transfer.bytesDone / elapsedSeconds : 0;

  return (
    <div className="rounded-xl border border-hairline bg-canvas-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[14px] font-medium text-ink">
            {transfer.direction === "outgoing" ? "To" : "From"} {transfer.peerName}
          </div>
          <ul className="mt-1 space-y-0.5">
            {transfer.items.map((item) => (
              <li key={item.itemId} className="truncate font-mono text-[12px] text-ink-mute">
                {item.name} · {formatBytes(item.size)}
              </li>
            ))}
          </ul>
        </div>
        <span className="shrink-0 rounded-full bg-canvas-soft px-2.5 py-1 font-mono text-[11px] text-ink-mute">
          {STATUS_LABEL[transfer.status]}
        </span>
      </div>

      {(transfer.status === "sending" || transfer.status === "receiving") && (
        <div className="mt-3">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-canvas-soft">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress * 100}%` }} />
          </div>
          <div className="mt-1.5 flex justify-between font-mono text-[11px] text-ink-faint">
            <span>{Math.round(progress * 100)}%</span>
            {speed > 0 && <span>{formatBytes(speed)}/s</span>}
          </div>
        </div>
      )}

      {transfer.status === "awaiting-approval" && (
        <div className="mt-4">
          <label className="flex items-center gap-2 text-[13px] text-ink-mute">
            <input
              type="checkbox"
              checked={alwaysTrust}
              onChange={(e) => setAlwaysTrust(e.target.checked)}
              className="h-3.5 w-3.5"
            />
            Always allow {transfer.peerName}
          </label>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => onRespond(transfer.id, true, alwaysTrust)}
              className="flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-[13px] font-medium text-white"
            >
              <IconCheck className="h-3.5 w-3.5" />
              Accept
            </button>
            <button
              onClick={() => onRespond(transfer.id, false, false)}
              className="flex items-center gap-1.5 rounded-full border border-hairline-strong px-4 py-1.5 text-[13px] font-medium text-ink-secondary"
            >
              <IconX className="h-3.5 w-3.5" />
              Decline
            </button>
          </div>
        </div>
      )}

      {transfer.status === "done" && transfer.direction === "incoming" && (
        <div className="mt-3 flex flex-wrap gap-2">
          {transfer.items.map((item) =>
            item.itemType === "file" && item.blobUrl ? (
              <a
                key={item.itemId}
                href={item.blobUrl}
                download={item.name}
                className="flex items-center gap-1.5 rounded-full border border-hairline-strong px-3 py-1.5 text-[12px] font-medium text-ink-secondary hover:border-ink/40"
              >
                <IconFile className="h-3.5 w-3.5" />
                Save {item.name}
              </a>
            ) : item.itemType !== "file" ? (
              <TextResult key={item.itemId} text={item.text ?? ""} />
            ) : null,
          )}
        </div>
      )}
    </div>
  );
}

function TextResult({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="max-w-full truncate rounded-full border border-hairline-strong px-3 py-1.5 text-[12px] font-mono text-ink-secondary hover:border-ink/40"
      title={text}
    >
      {copied ? "Copied" : text}
    </button>
  );
}
