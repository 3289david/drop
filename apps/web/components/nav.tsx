import Link from "next/link";
import { LogoMark } from "./icons";
import { LinkButton } from "./button";

export function Nav() {
  return (
    <header className="sticky top-4 z-50 mx-auto w-[calc(100%-2rem)] max-w-5xl">
      <div className="flex items-center justify-between rounded-full border border-hairline bg-canvas-card/90 px-5 py-2.5 shadow-[0_4px_24px_rgba(22,24,29,0.06)] backdrop-blur">
        <Link href="/" className="flex items-center gap-2 text-ink">
          <LogoMark className="h-6 w-6 text-primary" />
          <span className="text-[17px] font-semibold tracking-tight">Drop</span>
        </Link>
        <nav className="hidden items-center gap-7 text-[14px] font-medium text-ink-secondary sm:flex">
          <Link href="/#how-it-works" className="hover:text-ink">How it works</Link>
          <Link href="/#security" className="hover:text-ink">Security</Link>
          <Link href="/install" className="hover:text-ink">Helper</Link>
          <a href="https://github.com/danwoo1234/drop" className="hover:text-ink">GitHub</a>
        </nav>
        <LinkButton href="/app" className="!px-5 !py-2 text-[14px]">
          Open Drop
        </LinkButton>
      </div>
    </header>
  );
}
