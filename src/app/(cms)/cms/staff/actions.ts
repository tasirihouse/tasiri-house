"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { BUILT_IN_ROLES } from "@/server/auth/permissions";
import { ForbiddenError } from "@/server/auth/errors";
import { requireCmsTwoFactor } from "@/server/auth/cms-session";
import { createStaffInvite } from "@/server/cms/invites";
import { removeRole, type BrandScope } from "@/server/auth/roles";

function clientIp(headerStore: Headers) {
  return (
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip") ||
    null
  );
}

export async function inviteStaffAction(
  _previous: { error?: string; ok?: boolean } | null,
  formData: FormData,
) {
  const { session } = await requireCmsTwoFactor();
  const headerStore = await headers();
  const roleKey = String(formData.get("roleKey") ?? "");
  const scope = String(formData.get("scope") ?? "all") as BrandScope;
  const knownRole = BUILT_IN_ROLES.some((role) => role.key === roleKey);

  if (!knownRole) {
    return { error: "Choose a role." };
  }
  if (scope !== "all" && scope !== "eko" && scope !== "city") {
    return { error: "Choose a station." };
  }

  try {
    await createStaffInvite({
      actorUserId: session.user.id,
      email: String(formData.get("email") ?? ""),
      name: String(formData.get("name") ?? ""),
      roleKey,
      scope,
      ip: clientIp(headerStore),
    });
  } catch (error) {
    if (error instanceof ForbiddenError) {
      return { error: error.message };
    }
    const message =
      error instanceof Error ? error.message : "Could not send the invite";
    return { error: message };
  }

  revalidatePath("/cms/roles");
  revalidatePath("/cms", "layout");
  return { ok: true };
}

export async function removeStaffRoleAction(formData: FormData) {
  const { session } = await requireCmsTwoFactor();
  const headerStore = await headers();
  const userRoleId = String(formData.get("userRoleId") ?? "");
  if (!userRoleId) return;

  try {
    await removeRole({
      actorUserId: session.user.id,
      userRoleId,
      ip: clientIp(headerStore),
    });
  } catch (error) {
    if (error instanceof ForbiddenError) return;
    throw error;
  }

  revalidatePath("/cms/roles");
  revalidatePath("/cms", "layout");
}
