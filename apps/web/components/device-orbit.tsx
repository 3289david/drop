import { IconLaptop, IconMonitor, IconPhone, IconTerminal, LogoMark } from "./icons";

/**
 * Decorative hero illustration: conceptual "devices appear automatically"
 * constellation. Purely illustrative chrome — the real device list only
 * ever renders inside the /app screen from live signaling data.
 */
export function DeviceOrbit() {
  const nodes = [
    { icon: IconMonitor, x: 12, y: 18, label: "Windows" },
    { icon: IconLaptop, x: 86, y: 12, label: "macOS" },
    { icon: IconPhone, x: 90, y: 78, label: "Android" },
    { icon: IconTerminal, x: 8, y: 82, label: "Linux" },
  ];

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[420px]">
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
        {nodes.map((node) => (
          <path
            key={node.label}
            d={`M 50 50 Q ${(node.x + 50) / 2} ${(node.y + 50) / 2 - 8} ${node.x} ${node.y}`}
            className="orbit-line"
          />
        ))}
      </svg>

      <div className="absolute left-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-white shadow-[0_16px_40px_rgba(79,61,245,0.35)]">
        <LogoMark className="h-9 w-9" />
      </div>

      {nodes.map(({ icon: Icon, x, y, label }) => (
        <div
          key={label}
          className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5"
          style={{ left: `${x}%`, top: `${y}%` }}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-canvas-card text-ink shadow-[0_8px_24px_rgba(22,24,29,0.08)] ring-1 ring-hairline">
            <Icon className="h-5 w-5" />
          </div>
          <span className="rounded-full bg-canvas-card px-2 py-0.5 text-[11px] font-mono text-ink-mute ring-1 ring-hairline">
            {label}
          </span>
        </div>
      ))}
    </div>
  );
}
