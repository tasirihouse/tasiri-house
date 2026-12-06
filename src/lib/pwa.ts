export const PWA_VISITS_KEY = "tasiri-pwa-visits";
export const PWA_SEEN_KEY = "tasiri-pwa-seen-paths";
export const PWA_SNOOZE_KEY = "tasiri-pwa-snooze-until";
export const PWA_INSTALLED_KEY = "tasiri-pwa-installed";

/** Dismiss hides the banner for 2 days. */
export const PWA_SNOOZE_MS = 2 * 24 * 60 * 60 * 1000;
/** Show on the first visit once someone has been on a public page this long. */
export const PWA_ENGAGED_MS = 30_000;
export const PWA_MIN_VISITS = 2;

export function isCmsPath(pathname: string) {
  return pathname === "/cms" || pathname.startsWith("/cms/");
}

export function isInstallSnoozed(snoozeUntil: number, now: number) {
  return Number.isFinite(snoozeUntil) && snoozeUntil > now;
}

export function readSeenPaths(raw: string | null) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

export function recordPageView(input: {
  pathname: string;
  seenPaths: string[];
  visits: number;
}) {
  if (isCmsPath(input.pathname) || input.seenPaths.includes(input.pathname)) {
    return {
      seenPaths: input.seenPaths,
      visits: input.visits,
      counted: false,
    };
  }

  return {
    seenPaths: [...input.seenPaths, input.pathname],
    visits: input.visits + 1,
    counted: true,
  };
}

export function canOfferInstall(input: {
  visits: number;
  dwellReached: boolean;
  snoozed: boolean;
  installed: boolean;
  cms: boolean;
  hasPrompt: boolean;
  ios: boolean;
}) {
  if (input.cms || input.snoozed || input.installed) return false;
  if (!input.hasPrompt && !input.ios) return false;
  return input.visits >= PWA_MIN_VISITS || input.dwellReached;
}
