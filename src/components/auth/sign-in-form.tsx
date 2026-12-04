"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { signInSchema } from "@/lib/auth-schemas";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function SignInForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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

    const { data, error: signInError } = await authClient.signIn.email({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    setPending(false);

    if (signInError) {
      setError(signInError.message || "Could not sign in.");
      return;
    }

    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) {
      router.push("/two-factor");
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <FieldGroup className="gap-4">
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

        <Field data-invalid={Boolean(fieldErrors.password)}>
          <div className="flex items-center justify-between gap-2">
            <FieldLabel
              htmlFor="password"
              className="text-ink text-xs font-semibold"
            >
              Password
            </FieldLabel>
            <Link
              href="/forgot-password"
              className="text-eko text-xs font-medium transition hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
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
          <FieldError>{fieldErrors.password}</FieldError>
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
            Signing in…
          </>
        ) : (
          <>
            Sign in to Tasiri House
            <ArrowRight className="ml-2 size-4" />
          </>
        )}
      </Button>

      <p className="text-slate text-center text-xs">
        New to Tasiri House?{" "}
        <Link
          href="/sign-up"
          className="text-eko font-semibold underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
