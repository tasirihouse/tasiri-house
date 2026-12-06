import { AuthShell } from "@/components/auth/auth-shell";
import { CmsResetPasswordForm } from "@/components/cms/cms-password-forms";

export const instant = false;

type SearchParams = Promise<{ token?: string | string[] }>;

export default async function CmsResetPasswordPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const query = await searchParams;
  const token = Array.isArray(query.token) ? query.token[0] : query.token;

  return (
    <AuthShell mode="cms" title="Choose a new CMS password">
      <CmsResetPasswordForm token={token} />
    </AuthShell>
  );
}
