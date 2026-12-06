import { redirect } from "next/navigation";
import { TwoFactorEnrollForm } from "@/components/auth/two-factor-enroll-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { requireSession } from "@/server/auth/session";

export const instant = false;

export default async function TwoFactorEnrollPage() {
  const session = await requireSession();

  if (session.user.twoFactorEnabled) {
    redirect("/account");
  }

  return (
    <AuthShell
      title="Set up two-factor authentication"
      description="Add an authenticator app to protect your account."
    >
      <TwoFactorEnrollForm />
    </AuthShell>
  );
}
