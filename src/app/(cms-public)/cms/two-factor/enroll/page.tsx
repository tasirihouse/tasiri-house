import { redirect } from "next/navigation";
import { TwoFactorEnrollForm } from "@/components/auth/two-factor-enroll-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { requireCmsPrincipal } from "@/server/auth/cms-session";

export const instant = false;

export default async function CmsTwoFactorEnrollPage() {
  const { session } = await requireCmsPrincipal();

  if (session.user.twoFactorEnabled) {
    redirect("/cms");
  }

  return (
    <AuthShell
      mode="cms"
      title="Set up CMS two-factor"
      description="Staff must enrol an authenticator app before using the CMS."
    >
      <TwoFactorEnrollForm audience="cms" />
    </AuthShell>
  );
}
