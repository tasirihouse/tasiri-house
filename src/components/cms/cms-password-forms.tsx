"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cmsAuthClient } from "@/lib/cms-auth-client";
import { forgotPasswordSchema, resetPasswordSchema } from "@/lib/auth-schemas";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function CmsForgotPasswordForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    const form = new FormData(event.currentTarget);
    const parsed = forgotPasswordSchema.safeParse({
      email: form.get("email"),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid email.");
      setPending(false);
      return;
    }

    const { error: resetError } = await cmsAuthClient.requestPasswordReset({
      email: parsed.data.email,
      redirectTo: "/cms/reset-password",
    });
    setPending(false);
    if (resetError) {
      setError(resetError.message || "Could not start password reset.");
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="space-y-3 text-sm">
        <p>
          If a CMS account exists for that email, a reset link has been sent.
        </p>
        <Link href="/cms/sign-in" className="underline underline-offset-4">
          Back to CMS sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="email">Work email</FieldLabel>
          <Input id="email" name="email" type="email" required />
        </Field>
      </FieldGroup>
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </Button>
    </form>
  );
}

export function CmsResetPasswordForm({ token }: { token?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!token) {
    return (
      <p className="text-sm">
        This reset link is missing.{" "}
        <Link
          href="/cms/forgot-password"
          className="underline underline-offset-4"
        >
          Request a new one
        </Link>
      </p>
    );
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const form = new FormData(event.currentTarget);
    const parsed = resetPasswordSchema.safeParse({
      password: form.get("password"),
      confirmPassword: form.get("confirmPassword"),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the password.");
      setPending(false);
      return;
    }
    const { error: resetError } = await cmsAuthClient.resetPassword({
      newPassword: parsed.data.password,
      token: token!,
    });
    setPending(false);
    if (resetError) {
      setError(resetError.message || "Could not reset password.");
      return;
    }
    router.push("/cms/sign-in");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor="password">New password</FieldLabel>
          <Input id="password" name="password" type="password" required />
        </Field>
        <Field>
          <FieldLabel htmlFor="confirmPassword">Confirm password</FieldLabel>
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            required
          />
          <FieldError>{error}</FieldError>
        </Field>
      </FieldGroup>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Saving…" : "Update password"}
      </Button>
    </form>
  );
}
