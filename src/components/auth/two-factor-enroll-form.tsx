"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import QRCode from "qrcode";
import { authClient } from "@/lib/auth-client";
import { cmsAuthClient } from "@/lib/cms-auth-client";
import { twoFactorEnrollSchema } from "@/lib/auth-schemas";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function TwoFactorEnrollForm({
  audience = "viewer",
}: {
  audience?: "viewer" | "cms";
}) {
  const router = useRouter();
  const client = audience === "cms" ? cmsAuthClient : authClient;
  const doneHref = audience === "cms" ? "/cms" : "/account";
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [totpURI, setTotpURI] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [password, setPassword] = useState("");

  async function startEnrollment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    const form = new FormData(event.currentTarget);
    const nextPassword = String(form.get("password") ?? "");
    if (!nextPassword) {
      setFieldErrors({ password: "Password is required" });
      setPending(false);
      return;
    }

    const { data, error: enableError } = await client.twoFactor.enable({
      password: nextPassword,
      method: "totp",
    });

    setPending(false);

    if (enableError || !data || !("totpURI" in data)) {
      setError(enableError?.message || "Could not start two-factor enrolment.");
      return;
    }

    setPassword(nextPassword);
    setTotpURI(data.totpURI);
    setBackupCodes(data.backupCodes ?? []);
    const qr = await QRCode.toDataURL(data.totpURI, { width: 220, margin: 1 });
    setQrDataUrl(qr);
  }

  async function verifyEnrollment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    setPending(true);

    const form = new FormData(event.currentTarget);
    const parsed = twoFactorEnrollSchema.safeParse({
      password,
      code: form.get("code"),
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

    const { error: verifyError } = await client.twoFactor.verifyTotp({
      code: parsed.data.code,
    });

    setPending(false);

    if (verifyError) {
      setError(verifyError.message || "Invalid authentication code.");
      return;
    }

    router.push(doneHref);
    router.refresh();
  }

  if (!totpURI) {
    return (
      <form onSubmit={startEnrollment} className="space-y-4" noValidate>
        <FieldGroup>
          <Field data-invalid={Boolean(fieldErrors.password)}>
            <FieldLabel htmlFor="password">Confirm password</FieldLabel>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
            <FieldDescription>
              Required to enrol an authenticator app.
            </FieldDescription>
            <FieldError>{fieldErrors.password}</FieldError>
          </Field>
        </FieldGroup>

        {error ? <p className="text-destructive text-sm">{error}</p> : null}

        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Starting…" : "Continue"}
        </Button>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3 rounded-lg border p-4 text-sm">
        <p>Scan this QR code with your authenticator app.</p>
        {qrDataUrl ? (
          <Image
            src={qrDataUrl}
            alt="Two-factor authentication QR code"
            width={220}
            height={220}
            unoptimized
            className="mx-auto"
          />
        ) : null}
        <p className="text-muted-foreground text-xs break-all">{totpURI}</p>
        {backupCodes.length > 0 ? (
          <div className="space-y-2">
            <p className="font-medium">Backup codes</p>
            <ul className="grid grid-cols-2 gap-1 font-mono text-xs">
              {backupCodes.map((code) => (
                <li key={code}>{code}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      <form onSubmit={verifyEnrollment} className="space-y-4" noValidate>
        <FieldGroup>
          <Field data-invalid={Boolean(fieldErrors.code)}>
            <FieldLabel htmlFor="code">Enter a code to finish</FieldLabel>
            <Input
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
            />
            <FieldError>{fieldErrors.code}</FieldError>
          </Field>
        </FieldGroup>

        {error ? <p className="text-destructive text-sm">{error}</p> : null}

        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Verifying…" : "Enable two-factor"}
        </Button>
      </form>
    </div>
  );
}
