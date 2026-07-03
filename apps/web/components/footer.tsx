import Link from "next/link";
import { LogoMark } from "./icons";

const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Open Drop", href: "/app" },
      { label: "How it works", href: "/#how-it-works" },
      { label: "Security", href: "/#security" },
      { label: "Helper (optional)", href: "/install" },
    ],
  },
  {
    title: "Project",
    links: [
      { label: "Source on GitHub", href: "https://github.com/danwoo1234/drop" },
      { label: "Signaling server", href: "https://github.com/danwoo1234/drop/tree/main/apps/signaling" },
      { label: "Report an issue", href: "https://github.com/danwoo1234/drop/issues" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-32 bg-surface-dark px-6 py-16 text-on-dark">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col justify-between gap-12 sm:flex-row">
          <div>
            <div className="flex items-center gap-2">
              <LogoMark className="h-6 w-6" />
              <span className="text-[17px] font-semibold">Drop</span>
            </div>
            <p className="mt-3 max-w-xs text-[14px] leading-relaxed text-ash">
              Instant, peer-to-peer file sharing. No account, no upload, no server
              in the middle.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-12">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-ash">
                  {col.title}
                </div>
                <ul className="mt-3 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link href={link.href} className="text-[14px] text-on-dark/80 hover:text-on-dark">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-14 border-t border-white/10 pt-6 text-[12px] font-mono text-ash">
          drop.krl.kr — open source, self-hostable.
        </div>
      </div>
    </footer>
  );
}
