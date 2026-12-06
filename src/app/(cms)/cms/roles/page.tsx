import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { removeStaffRoleAction } from "@/app/(cms)/cms/staff/actions";
import { CmsPageHeader, CmsStatus } from "@/components/cms/cms-page-header";
import { StaffInviteForm } from "@/components/cms/staff-invite-form";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { requireCmsTwoFactor } from "@/server/auth/cms-session";
import { canAnywhere } from "@/server/auth/rbac";
import { listAssignableRoles } from "@/server/auth/roles";

export const instant = false;

export const metadata: Metadata = {
  title: "Roles",
};

export default async function CmsRolesPage() {
  const { session, principal } = await requireCmsTwoFactor();
  if (!canAnywhere(principal, "role.assign")) redirect("/cms");

  const [staff, invites, roles] = await Promise.all([
    prisma.staffUser.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        twoFactorEnabled: true,
        userRoles: {
          select: {
            id: true,
            role: { select: { name: true } },
            brand: { select: { name: true, slug: true } },
          },
        },
      },
    }),
    prisma.staffInvite.findMany({
      where: { acceptedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        name: true,
        roleKey: true,
        expiresAt: true,
        brand: { select: { name: true } },
      },
    }),
    listAssignableRoles(session.user.id),
  ]);

  return (
    <div className="space-y-6">
      <CmsPageHeader
        eyebrow="Platform"
        title="Roles"
        description="Invite someone into the CMS. There is no public sign-up, and a viewer account cannot be used here."
      />

      <section className="border-hairline bg-linen rounded-2xl border p-5">
        <h2 className="font-display text-ink text-xl">Send an invite</h2>
        <p className="text-slate mt-1 mb-4 text-sm">
          A station-scoped role only opens that station. Platform is for roles
          that cover both.
        </p>
        <StaffInviteForm
          roles={roles.map((role) => ({ key: role.key, name: role.name }))}
        />
      </section>

      <section
        id="invites"
        className="border-hairline bg-linen rounded-2xl border"
      >
        <header className="border-hairline border-b px-5 py-4">
          <h2 className="font-display text-ink text-xl">Open invites</h2>
        </header>
        {invites.length === 0 ? (
          <p className="text-slate px-5 py-8 text-sm">No open invites.</p>
        ) : (
          <ul>
            {invites.map((invite) => (
              <li
                key={invite.id}
                className="border-hairline flex flex-wrap items-baseline justify-between gap-2 border-b px-5 py-3 text-sm last:border-b-0"
              >
                <span>
                  <span className="text-ink font-medium">{invite.name}</span>
                  <span className="text-slate"> · {invite.email}</span>
                </span>
                <span className="text-slate">
                  {invite.roleKey}
                  {" · "}
                  {invite.brand?.name ?? "Platform"}
                  {" · expires "}
                  {invite.expiresAt.toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    timeZone: "Africa/Lagos",
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        id="accounts"
        className="border-hairline bg-linen rounded-2xl border"
      >
        <header className="border-hairline border-b px-5 py-4">
          <h2 className="font-display text-ink text-xl">Accounts</h2>
        </header>
        <ul>
          {staff.map((member) => (
            <li
              key={member.id}
              className="border-hairline border-b px-5 py-4 last:border-b-0"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-ink font-medium">{member.name}</p>
                  <p className="text-slate text-sm">{member.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <CmsStatus status={member.status} />
                  <span className="text-slate text-xs">
                    {member.twoFactorEnabled
                      ? "Authenticator on"
                      : "No authenticator"}
                  </span>
                </div>
              </div>
              {member.userRoles.length === 0 ? (
                <p className="text-slate mt-3 text-sm">No role</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {member.userRoles.map((grant) => (
                    <li
                      key={grant.id}
                      className="bg-canvas flex flex-wrap items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm"
                    >
                      <span>
                        {grant.role.name}
                        <span className="text-slate">
                          {" · "}
                          {grant.brand?.name ?? "Platform"}
                        </span>
                      </span>
                      <form action={removeStaffRoleAction}>
                        <input
                          type="hidden"
                          name="userRoleId"
                          value={grant.id}
                        />
                        <Button type="submit" variant="outline" size="sm">
                          Remove
                        </Button>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
