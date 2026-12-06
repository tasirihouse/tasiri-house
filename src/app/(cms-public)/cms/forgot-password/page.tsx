import { AuthShell } from "@/components/auth/auth-shell";
import { CmsForgotPasswordForm } from "@/components/cms/cms-password-forms";

export default function CmsForgotPasswordPage() {
  return (
    <AuthShell
      mode="cms"
      title="Reset CMS password"
      description="We'll send a link if a staff account exists for that email."
    >
      <CmsForgotPasswordForm />
    </AuthShell>
  );
}
