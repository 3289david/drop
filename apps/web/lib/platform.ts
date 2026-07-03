export type Platform = "windows" | "mac" | "linux" | "android" | "ios" | "unknown";

export function detectPlatform(userAgent: string): Platform {
  const ua = userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return "ios";
  if (/android/.test(ua)) return "android";
  if (/win/.test(ua)) return "windows";
  if (/mac os x|macintosh/.test(ua)) return "mac";
  if (/linux/.test(ua)) return "linux";
  return "unknown";
}

export const PLATFORM_LABEL: Record<Platform, string> = {
  windows: "Windows",
  mac: "macOS",
  linux: "Linux",
  android: "Android",
  ios: "iOS",
  unknown: "your device",
};
