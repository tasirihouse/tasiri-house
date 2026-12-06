import type { CmsEnvironment } from "@/lib/cms/environment";
import type { VisibleNavGroup } from "@/lib/cms/navigation";

export type CmsAlert = {
  id: string;
  title: string;
  detail: string;
  href: string;
};

export type CmsShellModel = {
  nav: VisibleNavGroup[];
  user: {
    name: string;
    email: string;
    initials: string;
    roleLine: string;
  };
  brand: {
    scope: string;
    locked: boolean;
    label: string;
    options: { slug: string; label: string }[];
  };
  environment: CmsEnvironment;
  environmentLabel: string;
  environmentHint: string;
  alerts: CmsAlert[];
  settingsHref: string | null;
  sidebarCollapsed: boolean;
};
