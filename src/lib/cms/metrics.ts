export const DASHBOARD_RANGES = ["7d", "30d", "90d"] as const;

export type DashboardRange = (typeof DASHBOARD_RANGES)[number];

export function parseRange(value: string | undefined): DashboardRange {
  if (value === "7d" || value === "30d" || value === "90d") return value;
  return "30d";
}

export function rangeLabel(range: DashboardRange) {
  if (range === "7d") return "Last 7 days";
  if (range === "90d") return "Last 90 days";
  return "Last 30 days";
}

export function rangeWindow(range: DashboardRange, now = new Date()) {
  const days = range === "7d" ? 7 : range === "90d" ? 90 : 30;
  const end = now;
  const start = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const previousStart = new Date(start.getTime() - days * 24 * 60 * 60 * 1000);
  return { days, start, end, previousStart };
}

export function comparePeriods(current: number, previous: number) {
  if (current === previous) return "Level with the prior range";
  if (previous === 0) return "None in the prior range";
  const pct = Math.round(((current - previous) / previous) * 100);
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct}% vs the prior range`;
}
