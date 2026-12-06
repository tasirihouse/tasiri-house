import { AuthShell } from "@/components/auth/auth-shell";
import { CmsTwoFactorForm } from "@/components/cms/cms-two-factor-form";
import { requireCmsSession } from "@/server/auth/cms-session";

export const instant = false;

export default async function CmsTwoFactorPage() {
  await requireCmsSession();

  return (
    <AuthShell
      mode="cms"
      title="CMS two-factor check"
      description="Enter the code from your authenticator app."
    >
      <CmsTwoFactorForm />
    </AuthShell>
  );
}
