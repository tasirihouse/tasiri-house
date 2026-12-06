import type { ReactNode } from "react";
import { Resend } from "resend";
import { ResetPasswordEmail } from "@/emails/reset-password";
import { StaffInviteEmail } from "@/emails/staff-invite";
import { VerifyEmail } from "@/emails/verify-email";
import { env } from "@/lib/env";

export type EmailDeliveryMode = "console" | "resend";

export type SendEmailInput = {
  to: string | string[];
  subject: string;
  react: ReactNode;
  text?: string;
  replyTo?: string;
  /** Printed with the console delivery log. Use it for magic links in local dev. */
  preview?: string;
};

function resolveDeliveryMode(): EmailDeliveryMode {
  if (env.EMAIL_DELIVERY === "console") return "console";
  if (env.EMAIL_DELIVERY === "resend") {
    if (!env.RESEND_API_KEY) {
      throw new Error(
        "EMAIL_DELIVERY=resend requires RESEND_API_KEY to be set",
      );
    }
    return "resend";
  }

  return env.RESEND_API_KEY ? "resend" : "console";
}

/**
 * Server-side mail. Call this from any server module or the seed script.
 * The from address is EMAIL_FROM, which must be on the verified Resend domain.
 */
export async function sendEmail(input: SendEmailInput): Promise<{
  mode: EmailDeliveryMode;
  id?: string;
}> {
  const mode = resolveDeliveryMode();
  const to = (Array.isArray(input.to) ? input.to : [input.to]).filter(Boolean);

  if (to.length === 0) {
    throw new Error("sendEmail requires at least one recipient");
  }

  if (mode === "console") {
    console.log(
      `\n[email] delivery=console to=${to.join(", ")}\nsubject: ${input.subject}${
        input.preview ? `\n${input.preview}` : ""
      }\n`,
    );
    return { mode: "console" };
  }

  const resend = new Resend(env.RESEND_API_KEY);
  const { data, error } = await resend.emails.send({
    from: env.EMAIL_FROM,
    to,
    subject: input.subject,
    react: input.react,
    text: input.text,
    replyTo: input.replyTo,
  });

  if (error) {
    throw new Error(`Resend failed: ${error.message}`);
  }

  return { mode: "resend", id: data?.id };
}

export type AuthEmailKind =
  | "email-verification"
  | "password-reset"
  | "cms-password-reset"
  | "staff-invite";

const AUTH_SUBJECT: Record<AuthEmailKind, string> = {
  "email-verification": "Verify your Tasiri House email",
  "password-reset": "Reset your Tasiri House password",
  "cms-password-reset": "Reset your Tasiri CMS password",
  "staff-invite": "You're invited to the Tasiri CMS",
};

export async function sendAuthEmail(input: {
  kind: AuthEmailKind;
  to: string;
  name: string;
  url: string;
}) {
  const react =
    input.kind === "email-verification"
      ? VerifyEmail({ name: input.name, url: input.url })
      : input.kind === "staff-invite"
        ? StaffInviteEmail({ name: input.name, url: input.url })
        : ResetPasswordEmail({ name: input.name, url: input.url });

  return sendEmail({
    to: input.to,
    subject: AUTH_SUBJECT[input.kind],
    react,
    preview: input.url,
  });
}
