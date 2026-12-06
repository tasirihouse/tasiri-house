import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CmsPageHeader } from "@/components/cms/cms-page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { auditActionLabel, formatWhen } from "@/lib/cms/format";
import { prisma } from "@/lib/prisma";
import { getCmsRequestContext } from "@/server/cms/context";
import { canAnywhere } from "@/server/auth/rbac";

export const instant = false;

export const metadata: Metadata = {
  title: "Audit log",
};

export default async function CmsAuditPage() {
  const ctx = await getCmsRequestContext();
  if (!canAnywhere(ctx.principal, "audit.view")) redirect("/cms");

  const entries = await prisma.auditLog.findMany({
    where: ctx.brandId ? { brandId: ctx.brandId } : {},
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      action: true,
      entityType: true,
      entityId: true,
      createdAt: true,
      ip: true,
      actor: { select: { name: true, email: true } },
      brand: { select: { name: true, slug: true } },
    },
  });

  return (
    <div>
      <CmsPageHeader
        eyebrow="Platform"
        title="Audit log"
        description={`The latest recorded actions, scoped to ${ctx.brandLabel}. Switch station in the top bar to narrow this list.`}
      />
      <section className="border-hairline bg-linen overflow-hidden rounded-2xl border">
        {entries.length === 0 ? (
          <p className="text-slate px-4 py-10 text-sm">
            No audit events for {ctx.brandLabel} yet.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Who</TableHead>
                <TableHead>Where</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="text-slate">
                    {formatWhen(entry.createdAt)}
                  </TableCell>
                  <TableCell>
                    <span className="text-ink block font-medium">
                      {auditActionLabel(entry.action)}
                    </span>
                    <span className="text-slate text-xs">
                      {entry.entityType}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="block">
                      {entry.actor?.name ?? "System"}
                    </span>
                    <span className="text-slate text-xs">
                      {entry.actor?.email ?? entry.ip ?? "—"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <BrandTag
                      slug={entry.brand?.slug ?? "platform"}
                      label={entry.brand?.name ?? "Platform"}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
      <p className="text-slate mt-3 text-xs">Latest 50 events.</p>
    </div>
  );
}

function BrandTag({ slug, label }: { slug: string; label: string }) {
  const tone =
    slug === "eko"
      ? "bg-eko-soft text-eko"
      : slug === "city"
        ? "bg-city-soft text-city"
        : "bg-canvas text-ink";
  return (
    <span className={`label-caps rounded-full px-2 py-0.5 ${tone}`}>
      {label}
    </span>
  );
}
