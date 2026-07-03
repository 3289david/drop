export function getSignalingUrl(clientId: string): string {
  const configured = process.env.NEXT_PUBLIC_SIGNALING_URL;
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const base = configured || `${protocol}//${window.location.host}/ws`;
  const url = new URL(base);
  url.searchParams.set("clientId", clientId);
  return url.toString();
}

export function getIceServers(): RTCIceServer[] {
  const configured = process.env.NEXT_PUBLIC_STUN_URLS;
  const urls = configured ? configured.split(",").map((u) => u.trim()) : ["stun:stun.l.google.com:19302"];
  return [{ urls }];
}
