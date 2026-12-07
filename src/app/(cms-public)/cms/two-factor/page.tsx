import { AuthShell } from "@/components/auth/auth-shell";
import { CmsTwoFactorForm } from "@/components/cms/cms-two-factor-form";

export const instant = false;

/**
 * Do not call requireCmsSession() here. After password sign-in with 2FA
 * enabled, Better Auth only sets a temporary challenge cookie — a full
 * session appears after TOTP verify. Requiring a session bounced users
 * straight back to /cms/sign-in.
 */
export default function CmsTwoFactorPage() {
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
