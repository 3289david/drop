import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { LinkButton } from "@/components/button";
import { IconCheck, IconTerminal } from "@/components/icons";
import { PlatformTabs } from "./platform-tabs";

export const metadata = {
  title: "Install — Drop",
  description: "Drop needs no installation. An optional Helper is in development for OS-level extras.",
};

export default function InstallPage() {
  return (
    <>
      <Nav />
      <main className="flex-1 px-6 py-20">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-[38px] font-light tracking-[-0.02em] text-ink">
            Nothing to install.
          </h1>
          <p className="mt-4 text-[16px] leading-relaxed text-ink-secondary">
            The core Drop experience — nearby device discovery, drag-and-drop
            file transfer, clipboard and text sharing — runs entirely inside a
            standard browser tab, on every OS below. There is no required
            download.
          </p>
          <div className="mt-8">
            <LinkButton href="/app" className="!px-7 !py-3 text-[16px]">
              Open drop.krl.kr
            </LinkButton>
          </div>

          <ul className="mt-10 grid gap-3 sm:grid-cols-2">
            {[
              "No download, no install, no admin permission",
              "Works in Chrome, Edge, Firefox, and Safari",
              "Files transfer directly between browsers, peer-to-peer",
              "Leave the tab open and the device stays visible to others nearby",
            ].map((line) => (
              <li key={line} className="flex items-start gap-2.5 text-[14px] text-ink-secondary">
                <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                {line}
              </li>
            ))}
          </ul>

          <div className="mt-20 border-t border-hairline pt-14">
            <h2 className="text-[24px] font-light tracking-[-0.01em] text-ink">
              Optional: Drop Helper
            </h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-mute">
              A small background companion is in active development for
              people who want OS-level extras: a right-click{" "}
              <span className="font-mono text-ink-secondary">
                &quot;Share with Drop&quot;
              </span>{" "}
              menu, staying discoverable without a browser tab open, and
              system clipboard sync. It is not required — everything above
              works without it.
            </p>

            <div className="mt-6">
              <PlatformTabs />
            </div>

            <div className="mt-6 rounded-xl bg-surface-dark p-6 font-mono text-[13px] leading-relaxed text-on-dark">
              <div className="flex items-center gap-2 text-ash">
                <IconTerminal className="h-4 w-4" />
                build the Helper from source
              </div>
              <pre className="mt-3 whitespace-pre-wrap">
{`git clone https://github.com/danwoo1234/drop.git
cd drop/apps/helper
cargo run --release`}
              </pre>
            </div>
            <p className="mt-3 text-[13px] text-ink-faint">
              No prebuilt binaries are published yet. Track progress and open
              issues on{" "}
              <a
                href="https://github.com/danwoo1234/drop"
                className="text-primary underline underline-offset-2"
              >
                GitHub
              </a>
              .
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
