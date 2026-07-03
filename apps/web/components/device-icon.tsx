import { IconLaptop, IconMonitor, IconPhone, IconTerminal } from "./icons";

export function DeviceIcon({ type, className }: { type: string; className?: string }) {
  switch (type) {
    case "mac":
      return <IconLaptop className={className} />;
    case "windows":
      return <IconMonitor className={className} />;
    case "linux":
      return <IconTerminal className={className} />;
    case "android":
    case "ios":
    case "mobile":
      return <IconPhone className={className} />;
    default:
      return <IconMonitor className={className} />;
  }
}
