import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { LinkButton } from "@/components/button";
import { DeviceOrbit } from "@/components/device-orbit";
import {
  IconCheck,
  IconClipboard,
  IconDevices,
  IconFile,
  IconFolder,
  IconImage,
  IconLink,
  IconShield,
  IconX,
} from "@/components/icons";

const NEVER_DO = [
  "Create an account",
  "Log in",
  "Generate a QR code",
  "Create a room",
  "Type in a code",
  "Type in an IP address",
  "Press a button to search for devices",
];

const STEPS = [
  {
    title: "Open drop.krl.kr",
    body: "On both devices, in any browser. Nothing to install for the core transfer.",
  },
  {
    title: "Your nearby device appears",
    body: "Devices on the same network show up on their own — no action required.",
  },
  {
    title: "Drag a file, drop it",
    body: "The transfer opens a direct peer-to-peer connection and starts immediately.",
  },
];

const FEATURES = [
  {
    icon: IconFile,
    title: "Any file, any size",
    body: "Photos, video, PDFs, archives, disk images — sent as raw bytes over a WebRTC data channel, chunked and streamed.",
  },
  {
    icon: IconFolder,
    title: "Whole folders",
    body: "Drop a folder and every file inside travels together, packed for the receiving side to unpack.",
  },
  {
    icon: IconDevices,
    title: "Many devices at once",
    body: "Select more than one nearby device and send the same drop to all of them in parallel.",
  },
  {
    icon: IconClipboard,
    title: "Clipboard & text",
    body: "Copy on one device, paste on another. Plain text and links send instantly, no file needed.",
  },
  {
    icon: IconImage,
    title: "Images that just work",
    body: "Paste a screenshot straight from your clipboard and it lands on the other device the same way.",
  },
  {
    icon: IconShield,
    title: "Peer-to-peer, encrypted",
    body: "Files travel directly between devices over an encrypted WebRTC channel. The server never sees file contents.",
  },
];

export default function Home() {
  return (
    <>
      <Nav />

      <main className="flex-1">
        {/* Hero */}
        <section className="gradient-mesh relative overflow-hidden px-6 pb-24 pt-20 sm:pt-28">
          <div className="mx-auto grid max-w-5xl items-center gap-16 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-canvas-card px-3 py-1 font-mono text-[12px] text-ink-mute">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                No sign-up. No QR. No room codes.
              </span>
              <h1 className="mt-6 text-[44px] font-light leading-[1.05] tracking-[-0.02em] text-ink sm:text-[56px]">
                Open. Drop. Done.
              </h1>
              <p className="mt-5 max-w-md text-[17px] leading-relaxed text-ink-secondary">
                Instant file sharing across every device on your network. Open the
                browser and the devices nearby are already there — drag a file to
                send it, peer-to-peer.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <LinkButton href="/app" className="!px-7 !py-3 text-[16px]">
                  Open Drop
                </LinkButton>
                <LinkButton href="#how-it-works" variant="secondary" className="!px-7 !py-3 text-[16px]">
                  See how it works
                </LinkButton>
              </div>
            </div>
            <DeviceOrbit />
          </div>
        </section>

        {/* Philosophy: what you never do */}
        <section className="px-6 py-20">
          <div className="mx-auto max-w-3xl rounded-2xl border border-hairline bg-canvas-card p-10 shadow-[0_1px_3px_rgba(22,24,29,0.06)]">
            <h2 className="text-[26px] font-light tracking-[-0.01em] text-ink">
              Three seconds to the first transfer.
            </h2>
            <p className="mt-2 text-[15px] text-ink-mute">
              That&apos;s the whole design brief. Here is everything Drop refuses
              to ask you to do:
            </p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {NEVER_DO.map((item) => (
                <li key={item} className="flex items-center gap-2.5 font-mono text-[14px] text-ink-secondary">
                  <IconX className="h-4 w-4 shrink-0 text-ruby" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-24 bg-canvas-soft px-6 py-24">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-[32px] font-light tracking-[-0.01em] text-ink">How it works</h2>
            <div className="mt-10 grid gap-8 sm:grid-cols-3">
              {STEPS.map((step, i) => (
                <div key={step.title}>
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-[14px] font-mono text-canvas">
                    {i + 1}
                  </div>
                  <h3 className="mt-4 text-[19px] font-medium text-ink">{step.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-mute">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="px-6 py-24">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-[32px] font-light tracking-[-0.01em] text-ink">Everything a share sheet should do</h2>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => (
                <div key={feature.title} className="rounded-xl border border-hairline bg-canvas-card p-7">
                  <feature.icon className="h-6 w-6 text-primary" />
                  <h3 className="mt-4 text-[17px] font-medium text-ink">{feature.title}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-ink-mute">{feature.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Security */}
        <section id="security" className="scroll-mt-24 bg-canvas-soft px-6 py-24">
          <div className="mx-auto grid max-w-5xl gap-12 lg:grid-cols-2">
            <div>
              <h2 className="text-[32px] font-light tracking-[-0.01em] text-ink">
                The server never touches your files
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-ink-secondary">
                Drop&apos;s signaling server only helps two browsers find each other
                and exchange connection details. Once a WebRTC data channel opens,
                file bytes flow directly between devices, encrypted with DTLS — the
                same transport security used by WebRTC video calls.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  "Direct peer-to-peer transfer, encrypted end-to-end in transit",
                  "The signaling server only relays connection setup, never file data",
                  "Devices are grouped by network — nothing is broadcast to the public internet",
                  "Open source: read exactly what runs, in apps/web and apps/signaling",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5 text-[14px] text-ink-secondary">
                    <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl bg-surface-dark p-8 font-mono text-[13px] leading-relaxed text-on-dark">
              <div className="text-ash"># the whole trust boundary</div>
              <div className="mt-3 space-y-1">
                <div><span className="text-lavender">browser A</span> --offer/answer(SDP)--&gt; <span className="text-ash">signaling</span></div>
                <div><span className="text-ash">signaling</span> --offer/answer(SDP)--&gt; <span className="text-lavender">browser B</span></div>
                <div className="pt-2"><span className="text-lavender">browser A</span> ==file bytes, DTLS==&gt; <span className="text-lavender">browser B</span></div>
              </div>
              <div className="mt-4 text-ash"># signaling never sees the bottom line</div>
            </div>
          </div>
        </section>

        {/* Text/link quick send */}
        <section className="px-6 py-24">
          <div className="mx-auto flex max-w-5xl flex-col items-start gap-8 rounded-2xl border border-hairline bg-canvas-card p-10 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <IconLink className="mt-1 h-6 w-6 shrink-0 text-primary" />
              <div>
                <h3 className="text-[19px] font-medium text-ink">Not just files</h3>
                <p className="mt-1 max-w-md text-[14px] text-ink-mute">
                  Paste a link or a line of text and send it the same way — no file
                  required, delivered the moment the other device is nearby.
                </p>
              </div>
            </div>
            <LinkButton href="/app" variant="secondary">
              Try it now
            </LinkButton>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
