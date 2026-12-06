import { AuthShell } from "@/components/auth/auth-shell";
import { CmsAcceptInviteForm } from "@/components/cms/cms-accept-invite-form";
import { findOpenStaffInvite } from "@/server/cms/invites";

export const instant = false;

type SearchParams = Promise<{ token?: string | string[] }>;

export default async function AcceptInvitePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const query = await searchParams;
  const token = Array.isArray(query.token) ? query.token[0] : query.token;
  const invite = token ? await findOpenStaffInvite(token) : null;

  return (
    <AuthShell
      mode="cms"
      title="Accept CMS invite"
      description="Choose a password for your staff account. Viewer sign-up does not create a CMS login."
    >
      {invite && token ? (
        <CmsAcceptInviteForm
          token={token}
          email={invite.email}
          name={invite.name}
        />
      ) : (
        <p className="text-sm">
          This invite is missing, expired, or already used. Ask a platform admin
          to send a new one.
        </p>
      )}
    </AuthShell>
  );
}
