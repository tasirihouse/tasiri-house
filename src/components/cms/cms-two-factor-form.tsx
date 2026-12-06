"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cmsAuthClient } from "@/lib/cms-auth-client";
import { twoFactorCodeSchema } from "@/lib/auth-schemas";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function CmsTwoFactorForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const form = new FormData(event.currentTarget);
    const parsed = twoFactorCodeSchema.safeParse({ code: form.get("code") });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter the code.");
      setPending(false);
      return;
    }
    const { error: verifyError } = await cmsAuthClient.twoFactor.verifyTotp({
      code: parsed.data.code,
    });
    setPending(false);
    if (verifyError) {
      setError(verifyError.message || "Invalid authentication code.");
      return;
    }
    router.push("/cms");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="code">Authenticator code</FieldLabel>
          <Input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
          />
          <FieldError>{error}</FieldError>
        </Field>
      </FieldGroup>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Verifying…" : "Verify"}
      </Button>
    </form>
  );
}
