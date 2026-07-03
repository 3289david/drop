"use client";

import { useState } from "react";
import { detectPlatform, PLATFORM_LABEL, type Platform } from "@/lib/platform";
import { IconLaptop, IconMonitor, IconPhone, IconTerminal } from "@/components/icons";

const PLATFORMS: { id: Platform; icon: typeof IconMonitor }[] = [
  { id: "windows", icon: IconMonitor },
  { id: "mac", icon: IconLaptop },
  { id: "linux", icon: IconTerminal },
  { id: "android", icon: IconPhone },
  { id: "ios", icon: IconPhone },
];

const HELPER_NOTE: Record<Platform, string> = {
  windows: "Builds with cargo on Windows 10+. A signed .exe installer ships once the Helper leaves development.",
  mac: "Builds with cargo on macOS 12+ (Apple Silicon or Intel). A notarized .dmg ships once the Helper leaves development.",
  linux: "Builds with cargo on any recent distro. A .deb/.rpm and static binary ship once the Helper leaves development.",
  android: "The Helper is a desktop background service. On Android, drop.krl.kr in your browser is the whole experience.",
  ios: "The Helper is a desktop background service. On iOS, drop.krl.kr in Safari is the whole experience.",
  unknown: "Open drop.krl.kr in your browser — that's the entire Drop experience on this device.",
};

export function PlatformTabs() {
  const [active, setActive] = useState<Platform>(() =>
    typeof navigator !== "undefined" ? detectPlatform(navigator.userAgent) : "unknown",
  );

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {PLATFORMS.map(({ id, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActive(id)}
            className={`flex items-center gap-2 rounded-full border px-4 py-2 text-[14px] font-medium transition-colors ${
              active === id
                ? "border-ink bg-ink text-canvas"
                : "border-hairline bg-canvas-card text-ink-secondary hover:border-ink/40"
            }`}
          >
            <Icon className="h-4 w-4" />
            {PLATFORM_LABEL[id]}
          </button>
        ))}
      </div>

      <div className="mt-6 rounded-xl border border-hairline bg-canvas-card p-6">
        <p className="text-[14px] text-ink-secondary">{HELPER_NOTE[active]}</p>
      </div>
    </div>
  );
}
