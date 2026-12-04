"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { signUpSchema } from "@/lib/auth-schemas";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function SignUpForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    setPending(true);

    const form = new FormData(event.currentTarget);
    const parsed = signUpSchema.safeParse({
      name: form.get("name"),
      email: form.get("email"),
      phone: form.get("phone") || undefined,
      password: form.get("password"),
      confirmPassword: form.get("confirmPassword"),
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

    const { error: signUpError } = await authClient.signUp.email({
      name: parsed.data.name,
      email: parsed.data.email,
      password: parsed.data.password,
      phone: parsed.data.phone,
    });

    setPending(false);

    if (signUpError) {
      setError(signUpError.message || "Could not create your account.");
      return;
    }

    setDone(true);
    router.refresh();
  }

  if (done) {
    return (
      <div className="border-eko/25 bg-eko-soft/60 space-y-4 rounded-xl border p-5 text-sm">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="text-eko mt-0.5 size-5 shrink-0" />
          <div className="space-y-1">
            <p className="text-ink font-semibold">Account created</p>
            <p className="text-slate text-xs leading-relaxed">
              Check your email for a verification link before signing in. In
              development, the verification link is printed in the server
              terminal.
            </p>
          </div>
        </div>
        <Link
          href="/sign-in"
          className="bg-eko inline-flex h-10 w-full items-center justify-center rounded-full px-4 text-xs font-semibold text-white transition hover:bg-[#843e25]"
        >
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <FieldGroup className="gap-3.5">
        <Field data-invalid={Boolean(fieldErrors.name)}>
          <FieldLabel htmlFor="name" className="text-ink text-xs font-semibold">
            Full name
          </FieldLabel>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            placeholder="Adaeze Okafor"
            className="border-hairline bg-canvas text-ink placeholder:text-slate/60 focus-visible:border-eko focus-visible:ring-eko/20 h-11 rounded-xl px-3.5 text-sm"
            required
          />
          <FieldError>{fieldErrors.name}</FieldError>
        </Field>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field data-invalid={Boolean(fieldErrors.email)}>
            <FieldLabel
              htmlFor="email"
              className="text-ink text-xs font-semibold"
            >
              Email address
            </FieldLabel>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className="border-hairline bg-canvas text-ink placeholder:text-slate/60 focus-visible:border-eko focus-visible:ring-eko/20 h-11 rounded-xl px-3.5 text-sm"
              required
            />
            <FieldError>{fieldErrors.email}</FieldError>
          </Field>

          <Field data-invalid={Boolean(fieldErrors.phone)}>
            <FieldLabel
              htmlFor="phone"
              className="text-ink text-xs font-semibold"
            >
              Phone <span className="text-slate font-normal">(optional)</span>
            </FieldLabel>
            <Input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+234 800 000 0000"
              className="border-hairline bg-canvas text-ink placeholder:text-slate/60 focus-visible:border-eko focus-visible:ring-eko/20 h-11 rounded-xl px-3.5 text-sm"
            />
            <FieldError>{fieldErrors.phone}</FieldError>
          </Field>
        </div>

        <Field data-invalid={Boolean(fieldErrors.password)}>
          <FieldLabel
            htmlFor="password"
            className="text-ink text-xs font-semibold"
          >
            Password
          </FieldLabel>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Minimum 10 characters"
              className="border-hairline bg-canvas text-ink placeholder:text-slate/60 focus-visible:border-eko focus-visible:ring-eko/20 h-11 rounded-xl pr-10 pl-3.5 text-sm"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="text-slate hover:bg-hairline/50 hover:text-ink absolute top-1/2 right-2.5 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-lg transition"
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
          <FieldDescription className="text-slate text-[11px]">
            At least 10 characters.
          </FieldDescription>
          <FieldError>{fieldErrors.password}</FieldError>
        </Field>

        <Field data-invalid={Boolean(fieldErrors.confirmPassword)}>
          <FieldLabel
            htmlFor="confirmPassword"
            className="text-ink text-xs font-semibold"
          >
            Confirm password
          </FieldLabel>
          <div className="relative">
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              className="border-hairline bg-canvas text-ink placeholder:text-slate/60 focus-visible:border-eko focus-visible:ring-eko/20 h-11 rounded-xl pr-10 pl-3.5 text-sm"
              required
            />
            <button
              type="button"
              onClick={() => setShowConfirm((value) => !value)}
              aria-label={
                showConfirm ? "Hide confirm password" : "Show confirm password"
              }
              className="text-slate hover:bg-hairline/50 hover:text-ink absolute top-1/2 right-2.5 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-lg transition"
            >
              {showConfirm ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
          <FieldError>{fieldErrors.confirmPassword}</FieldError>
        </Field>
      </FieldGroup>

      {error ? (
        <div
          role="alert"
          className="border-destructive/30 bg-destructive/10 text-destructive rounded-xl border px-3.5 py-2.5 text-xs font-medium"
        >
          {error}
        </div>
      ) : null}

      <Button
        type="submit"
        className="bg-eko h-11 w-full rounded-full text-sm font-semibold text-white shadow-xs transition hover:bg-[#843e25]"
        disabled={pending}
      >
        {pending ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" />
            Creating account…
          </>
        ) : (
          <>
            Create Tasiri House account
            <ArrowRight className="ml-2 size-4" />
          </>
        )}
      </Button>

      <p className="text-slate text-center text-xs">
        Already have an account?{" "}
        <Link
          href="/sign-in"
          className="text-eko font-semibold underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
