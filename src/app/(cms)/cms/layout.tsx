import type { Metadata } from "next";
import { CmsShell } from "@/components/cms/shell/cms-shell";
import { loadCmsShell } from "@/server/cms/context";

export const instant = false;

export const metadata: Metadata = {
  title: {
    default: "CMS",
    template: "%s · Tasiri CMS",
  },
};

export default async function CmsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const shell = await loadCmsShell();
  return <CmsShell shell={shell}>{children}</CmsShell>;
}
