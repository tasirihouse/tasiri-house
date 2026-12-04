import { SignInForm } from "@/components/auth/sign-in-form";
import { AuthShell } from "@/components/auth/auth-shell";

export default function SignInPage() {
  return (
    <AuthShell
      mode="sign-in"
      title="Welcome back"
      description="Sign in to your Tasiri House account."
    >
      <SignInForm />
    </AuthShell>
  );
}
