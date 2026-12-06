import type { Metadata } from "next";
import { CmsSignOut } from "@/components/cms/cms-sign-out";
import { CmsPageHeader } from "@/components/cms/cms-page-header";
import { Button } from "@/components/ui/button";
import { deviceLabel, formatWhen } from "@/lib/cms/format";
import { prisma } from "@/lib/prisma";
import { revokeStaffSessionAction } from "@/app/(cms)/cms/actions";
import { requireCmsTwoFactor } from "@/server/auth/cms-session";

export const instant = false;

export const metadata: Metadata = {
  title: "Your account",
};

export default async function CmsAccountPage() {
  const { session } = await requireCmsTwoFactor();
  const sessions = await prisma.staffSession.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      updatedAt: true,
      expiresAt: true,
      ipAddress: true,
      userAgent: true,
    },
  });

  return (
    <div className="space-y-6">
      <CmsPageHeader
        eyebrow="Account"
        title={session.user.name}
        description={session.user.email}
      />

      <section className="border-hairline bg-linen rounded-2xl border px-5 py-4">
        <h2 className="font-display text-ink text-xl">Two-factor</h2>
        <p className="text-slate mt-2 max-w-xl text-sm leading-relaxed">
          An authenticator is on for this account. Backup codes were shown once,
          when it was enrolled, and are not displayed again.
        </p>
      </section>

      <section className="border-hairline bg-linen rounded-2xl border">
        <header className="border-hairline border-b px-5 py-4">
          <h2 className="font-display text-ink text-xl">Sessions</h2>
          <p className="text-slate mt-1 text-sm">
            Devices signed in to the CMS with this account.
          </p>
        </header>
        <ul>
          {sessions.map((item) => {
            const current = item.id === session.session.id;
            return (
              <li
                key={item.id}
                className="border-hairline flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 last:border-b-0"
              >
                <div>
                  <p className="text-ink text-sm font-medium">
                    {deviceLabel(item.userAgent)}
                    {current ? (
                      <span className="label-caps text-eko ml-2">
                        This device
                      </span>
                    ) : null}
                  </p>
                  <p className="text-slate mt-1 text-xs">
                    {item.ipAddress ?? "Unknown address"}
                    {" · active "}
                    {formatWhen(item.updatedAt)}
                    {" · expires "}
                    {item.expiresAt.toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      timeZone: "Africa/Lagos",
                    })}
                  </p>
                </div>
                {current ? null : (
                  <form action={revokeStaffSessionAction}>
                    <input type="hidden" name="sessionId" value={item.id} />
                    <Button type="submit" variant="outline" size="sm">
                      Sign out device
                    </Button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <CmsSignOut />
    </div>
  );
}
