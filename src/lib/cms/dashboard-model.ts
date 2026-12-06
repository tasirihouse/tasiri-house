import type { DashboardRange } from "@/lib/cms/metrics";

export type DashboardKpi = {
  id: string;
  label: string;
  value: string;
  hint: string;
  comparison: string | null;
};

export type DashboardAttention = {
  id: string;
  title: string;
  detail: string;
  href: string | null;
};

export type DashboardActivity = {
  id: string;
  title: string;
  detail: string;
  when: string;
};

export type DashboardStation = {
  id: string;
  label: string;
  count: number;
  tone: "eko" | "city" | "platform";
};

type DashboardBase = {
  greeting: string;
  name: string;
  brandLabel: string;
  brandSlug: string;
  range: DashboardRange;
};

export type DashboardModel =
  | (DashboardBase & {
      kind: "operations";
      kpis: DashboardKpi[];
      attention: DashboardAttention[];
      activity: DashboardActivity[] | null;
      stations: DashboardStation[] | null;
    })
  | (DashboardBase & {
      kind: "editorial";
      capabilities: string[];
    })
  | (DashboardBase & {
      kind: "support";
      canLookup: boolean;
      recent: {
        id: string;
        name: string;
        email: string;
        when: string;
        status: string;
      }[];
    })
  | (DashboardBase & {
      kind: "finance";
    })
  | (DashboardBase & {
      kind: "home";
    });
