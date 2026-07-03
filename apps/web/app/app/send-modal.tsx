"use client";

import { useRef, useState } from "react";
import { DeviceIcon } from "@/components/device-icon";
import { IconFolder, IconLink, IconUpload, IconX } from "@/components/icons";
import { collectFilesFromFileList } from "@/lib/collect-files";
import type { DropInput, PeerInfo } from "@/lib/drop-session";

export function SendModal({
  peer,
  onClose,
  onSend,
}: {
  peer: PeerInfo;
  onClose: () => void;
  onSend: (inputs: DropInput[]) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");

  function sendFiles(fileList: FileList) {
    const collected = collectFilesFromFileList(fileList);
    onSend(
      collected.map(({ file, relativePath }) => ({
        itemType: "file",
        file,
        name: relativePath,
      })),
    );
    onClose();
  }

  function sendText() {
    const trimmed = text.trim();
    if (!trimmed) return;
    const isLink = /^https?:\/\//i.test(trimmed);
    onSend([{ itemType: isLink ? "link" : "text", text: trimmed, name: isLink ? trimmed : "Text" }]);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-2xl bg-canvas-card p-6 shadow-[0_24px_64px_rgba(22,24,29,0.25)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-canvas-soft ring-1 ring-hairline">
              <DeviceIcon type={peer.deviceType} className="h-4 w-4" />
            </div>
            <span className="text-[15px] font-medium text-ink">{peer.displayName}</span>
          </div>
          <button onClick={onClose} className="text-ink-mute hover:text-ink">
            <IconX className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center gap-2 rounded-xl border border-hairline py-5 text-[13px] font-medium text-ink-secondary hover:border-ink/30"
          >
            <IconUpload className="h-5 w-5" />
            Files
          </button>
          <button
            onClick={() => folderInputRef.current?.click()}
            className="flex flex-col items-center gap-2 rounded-xl border border-hairline py-5 text-[13px] font-medium text-ink-secondary hover:border-ink/30"
          >
            <IconFolder className="h-5 w-5" />
            Folder
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-xl border border-hairline-strong px-3 py-2">
          <IconLink className="h-4 w-4 shrink-0 text-ink-faint" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendText()}
            placeholder="Paste text or a link"
            className="flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-ink-faint"
          />
          <button
            onClick={sendText}
            disabled={!text.trim()}
            className="rounded-full bg-primary px-3 py-1 text-[13px] font-medium text-white disabled:opacity-30"
          >
            Send
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && sendFiles(e.target.files)}
        />
        <input
          ref={folderInputRef}
          type="file"
          multiple
          // @ts-expect-error non-standard attribute, supported by Chromium/Firefox for folder picking
          webkitdirectory=""
          className="hidden"
          onChange={(e) => e.target.files && sendFiles(e.target.files)}
        />
      </div>
    </div>
  );
}
