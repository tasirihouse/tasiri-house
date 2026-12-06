export function lagosGreeting(now = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: "Africa/Lagos",
    }).format(now),
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function firstName(name: string) {
  const part = name.trim().split(/\s+/)[0];
  return part || "there";
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TH";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function formatWhen(date: Date, now = new Date()) {
  const diff = now.getTime() - date.getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 36) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 14) return `${days}d ago`;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(date);
}

export function formatCount(value: number) {
  return new Intl.NumberFormat("en-GB").format(value);
}

const AUDIT_ACTIONS: Record<string, string> = {
  "role.assign": "Assigned a role",
  "role.remove": "Removed a role",
  "staff.invite": "Sent a staff invite",
  "staff.invite.accept": "Accepted a staff invite",
};

export function auditActionLabel(action: string) {
  return AUDIT_ACTIONS[action] ?? action.replaceAll(".", " ");
}

export function deviceLabel(userAgent: string | null) {
  if (!userAgent) return "Unknown browser";
  const browser = userAgent.includes("Edg/")
    ? "Edge"
    : userAgent.includes("Chrome/")
      ? "Chrome"
      : userAgent.includes("Safari/")
        ? "Safari"
        : userAgent.includes("Firefox/")
          ? "Firefox"
          : "Browser";
  const os =
    userAgent.includes("iPhone") || userAgent.includes("iPad")
      ? "iOS"
      : userAgent.includes("Mac OS")
        ? "macOS"
        : userAgent.includes("Windows")
          ? "Windows"
          : userAgent.includes("Android")
            ? "Android"
            : userAgent.includes("Linux")
              ? "Linux"
              : "device";
  return `${browser} on ${os}`;
}
