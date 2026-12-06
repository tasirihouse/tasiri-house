"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cmsAuthClient } from "@/lib/cms-auth-client";
import { signInSchema } from "@/lib/auth-schemas";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

export function CmsSignInForm({ invited = false }: { invited?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    setPending(true);

    const form = new FormData(event.currentTarget);
    const parsed = signInSchema.safeParse({
      email: form.get("email"),
      password: form.get("password"),
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      setPending(false);
      return;
    }

    const { data, error: signInError } = await cmsAuthClient.signIn.email({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    setPending(false);

    if (signInError) {
      setError(signInError.message || "Could not sign in.");
      return;
    }

    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) {
      router.push("/cms/two-factor");
      return;
    }

    router.push("/cms");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {invited ? (
        <p className="rounded-lg border px-3 py-2 text-sm">
          Your CMS account is ready. Sign in with the password you just chose.
        </p>
      ) : null}
      <FieldGroup className="gap-4">
        <Field data-invalid={Boolean(fieldErrors.email)}>
          <FieldLabel htmlFor="email">Work email</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
          />
          <FieldError>{fieldErrors.email}</FieldError>
        </Field>
        <Field data-invalid={Boolean(fieldErrors.password)}>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            required
          />
          <FieldError>{fieldErrors.password}</FieldError>
        </Field>
      </FieldGroup>
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in to CMS"}
      </Button>
      <p className="text-muted-foreground text-sm">
        <Link
          href="/cms/forgot-password"
          className="underline underline-offset-4"
        >
          Forgot password
        </Link>
      </p>
      <p className="text-muted-foreground text-sm">
        CMS accounts are invite-only and are not viewer accounts.
      </p>
    </form>
  );
}
