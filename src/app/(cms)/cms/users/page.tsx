import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CmsPageHeader, CmsStatus } from "@/components/cms/cms-page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatWhen } from "@/lib/cms/format";
import { prisma } from "@/lib/prisma";
import { requireCmsTwoFactor } from "@/server/auth/cms-session";
import { canAnywhere } from "@/server/auth/rbac";

export const instant = false;

export const metadata: Metadata = {
  title: "Users",
};

type SearchParams = Promise<{ q?: string | string[] }>;

export default async function CmsUsersPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { principal } = await requireCmsTwoFactor();
  if (!canAnywhere(principal, "user.view")) redirect("/cms");

  const query = await searchParams;
  const raw = Array.isArray(query.q) ? query.q[0] : query.q;
  const q = raw?.trim().slice(0, 80) ?? "";

  const viewers = await prisma.user.findMany({
    where: q
      ? {
          OR: [
            { email: { contains: q, mode: "insensitive" } },
            { name: { contains: q, mode: "insensitive" } },
          ],
        }
      : {},
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      name: true,
      email: true,
      status: true,
      emailVerified: true,
      twoFactorEnabled: true,
      createdAt: true,
    },
  });

  return (
    <div>
      <CmsPageHeader
        eyebrow="Audience"
        title="Users"
        description="Viewer accounts. They are not tied to a station yet, so this list stays platform-wide. Staff live under Roles."
      >
        <form action="/cms/users" method="get" className="flex gap-2">
          <Input
            name="q"
            defaultValue={q}
            placeholder="Name or email"
            className="border-hairline bg-linen w-56"
          />
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>
      </CmsPageHeader>

      <section className="border-hairline bg-linen overflow-hidden rounded-2xl border">
        {viewers.length === 0 ? (
          <p className="text-slate px-4 py-10 text-sm">
            {q ? `No viewers matched “${q}”.` : "No viewer accounts yet."}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {viewers.map((viewer) => (
                <TableRow key={viewer.id}>
                  <TableCell className="font-medium">{viewer.name}</TableCell>
                  <TableCell>
                    <span className="block">{viewer.email}</span>
                    <span className="text-slate text-xs">
                      {viewer.emailVerified
                        ? "Email confirmed"
                        : "Email unconfirmed"}
                      {viewer.twoFactorEnabled ? " · Authenticator" : ""}
                    </span>
                  </TableCell>
                  <TableCell>
                    <CmsStatus status={viewer.status} />
                  </TableCell>
                  <TableCell className="text-slate">
                    {formatWhen(viewer.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
      <p className="text-slate mt-3 text-xs">
        Showing the latest {viewers.length === 50 ? "50" : viewers.length}.{" "}
        {q ? (
          <Link
            href="/cms/users"
            className="text-eko underline-offset-4 hover:underline"
          >
            Clear search
          </Link>
        ) : null}
      </p>
    </div>
  );
}
