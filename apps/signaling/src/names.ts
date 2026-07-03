const ADJECTIVES = [
  "Quiet", "Swift", "Amber", "Coral", "Violet", "Golden", "Silver", "Cobalt",
  "Cedar", "Maple", "Willow", "Ember", "Frost", "Marble", "Copper", "Slate",
  "Indigo", "Lunar", "Solar", "Misty", "Rapid", "Gentle", "Bright", "Calm",
];

const NOUNS = [
  "Falcon", "Otter", "Heron", "Lynx", "Sparrow", "Marten", "Finch", "Badger",
  "Kestrel", "Wren", "Fennec", "Ibis", "Osprey", "Puffin", "Tern", "Vole",
  "Magpie", "Rook", "Plover", "Stoat", "Curlew", "Grouse", "Harrier", "Merlin",
];

/** Deterministic-per-peer, human-friendly device label (e.g. "Amber Falcon"). */
export function displayNameFromId(peerId: string): string {
  const hash = hashString(peerId);
  const adjective = ADJECTIVES[hash % ADJECTIVES.length];
  const noun = NOUNS[Math.floor(hash / ADJECTIVES.length) % NOUNS.length];
  return `${adjective} ${noun}`;
}

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export type DeviceType = "windows" | "mac" | "linux" | "android" | "ios" | "desktop" | "mobile";

/** Best-effort device family from the browser's User-Agent header. */
export function deviceTypeFromUserAgent(userAgent: string | undefined): DeviceType {
  const ua = (userAgent ?? "").toLowerCase();
  if (ua.includes("iphone") || ua.includes("ipad") || ua.includes("ipod")) return "ios";
  if (ua.includes("android")) return "android";
  if (ua.includes("windows")) return "windows";
  if (ua.includes("mac os x") || ua.includes("macintosh")) return "mac";
  if (ua.includes("linux")) return "linux";
  if (ua.includes("mobile")) return "mobile";
  return "desktop";
}
