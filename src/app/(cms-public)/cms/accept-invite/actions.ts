"use server";

import { redirect } from "next/navigation";
import { resetPasswordSchema } from "@/lib/auth-schemas";
import { ForbiddenError } from "@/server/auth/errors";
import { acceptStaffInvite } from "@/server/cms/invites";

export async function acceptInviteAction(
  _previous: { error: string } | null,
  formData: FormData,
) {
  const token = String(formData.get("token") ?? "");
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  const name = String(formData.get("name") ?? "").trim();

  if (name.length < 2) {
    return { error: "Name must be at least 2 characters." };
  }
  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Check the password and try again.",
    };
  }

  try {
    await acceptStaffInvite({
      token,
      name,
      password: parsed.data.password,
    });
  } catch (error) {
    if (error instanceof ForbiddenError) {
      return { error: error.message };
    }
    throw error;
  }

  redirect("/cms/sign-in?invited=1");
}
