import "server-only";

import { Resend } from "resend";
import { env } from "@/lib/env";
import { ResetPasswordEmail } from "@/emails/reset-password";
import { VerifyEmail } from "@/emails/verify-email";

export type AuthEmailKind = "email-verification" | "password-reset";

function resolveDeliveryMode(): "console" | "resend" {
  if (env.EMAIL_DELIVERY === "console") return "console";
  if (env.EMAIL_DELIVERY === "resend") {
    if (!env.RESEND_API_KEY) {
      throw new Error(
        "EMAIL_DELIVERY=resend requires RESEND_API_KEY to be set",
      );
    }
    return "resend";
  }

  // auto
  return env.RESEND_API_KEY ? "resend" : "console";
}

export async function sendAuthEmail(input: {
  kind: AuthEmailKind;
  to: string;
  name: string;
  url: string;
}) {
  const mode = resolveDeliveryMode();

  if (mode === "console") {
    console.log(
      `\n[email:${input.kind}] delivery=console to=${input.to}\n${input.url}\n`,
    );
    return { mode: "console" as const };
  }

  const resend = new Resend(env.RESEND_API_KEY);
  const subject =
    input.kind === "email-verification"
      ? "Verify your Tasiri House email"
      : "Reset your Tasiri House password";

  const react =
    input.kind === "email-verification"
      ? VerifyEmail({ name: input.name, url: input.url })
      : ResetPasswordEmail({ name: input.name, url: input.url });

  const { error } = await resend.emails.send({
    from: env.EMAIL_FROM,
    to: input.to,
    subject,
    react,
  });

  if (error) {
    throw new Error(`Resend failed: ${error.message}`);
  }

  return { mode: "resend" as const };
}
