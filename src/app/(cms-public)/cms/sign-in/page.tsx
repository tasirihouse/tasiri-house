import { AuthShell } from "@/components/auth/auth-shell";
import { CmsSignInForm } from "@/components/cms/cms-sign-in-form";

export const instant = false;

type SearchParams = Promise<{ invited?: string | string[] }>;

export default async function CmsSignInPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const query = await searchParams;
  const invitedRaw = Array.isArray(query.invited)
    ? query.invited[0]
    : query.invited;

  return (
    <AuthShell
      mode="cms"
      title="CMS sign in"
      description="Staff only. This login is separate from a viewer account, and there is no sign-up."
    >
      <CmsSignInForm invited={invitedRaw === "1"} />
    </AuthShell>
  );
}
