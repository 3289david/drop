import type { IncomingMessage } from "node:http";

/**
 * Buckets peers into the same "room" when they share a network. Two devices
 * on the same LAN present the same public IP to this server (they share one
 * router/NAT), so grouping by client IP reproduces "same Wi-Fi" discovery
 * without any client-side network probing. Behind a reverse proxy, the real
 * client IP arrives via X-Forwarded-For.
 */
export function networkKeyFor(req: IncomingMessage): string {
  const forwardedFor = req.headers["x-forwarded-for"];
  const header = Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor;
  const rawIp = header?.split(",")[0]?.trim() || req.socket.remoteAddress || "unknown";
  return normalizeIp(rawIp);
}

function normalizeIp(ip: string): string {
  // Collapse IPv4-mapped IPv6 addresses (::ffff:127.0.0.1) to plain IPv4.
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return mapped[1];
  if (ip === "::1") return "127.0.0.1";
  return ip;
}
