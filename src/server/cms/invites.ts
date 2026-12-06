import "server-only";

import { randomUUID } from "node:crypto";
import { env } from "@/lib/env";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { BUILT_IN_ROLES, type BuiltInRoleKey } from "@/server/auth/permissions";
import { assertCan, loadPrincipal } from "@/server/auth/rbac";
import type { BrandScope } from "@/server/auth/roles";
import { writeAudit } from "@/server/audit";
import { ForbiddenError } from "@/server/auth/errors";
import { sendAuthEmail } from "@/server/email";
import { hashInviteToken, newInviteToken } from "@/server/cms/invite-token";

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const ROLE_KEYS = new Set<string>(BUILT_IN_ROLES.map((role) => role.key));

function inviteUrl(token: string) {
  const base = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return `${base}/cms/accept-invite?token=${encodeURIComponent(token)}`;
}

export async function findOpenStaffInvite(token: string) {
  const invite = await prisma.staffInvite.findUnique({
    where: { tokenHash: hashInviteToken(token) },
  });
  if (
    !invite ||
    invite.acceptedAt ||
    invite.expiresAt.getTime() <= Date.now()
  ) {
    return null;
  }
  return invite;
}

export async function createStaffInvite(input: {
  actorUserId: string;
  email: string;
  name: string;
  roleKey: string;
  scope: BrandScope;
  ip?: string | null;
}) {
  const principal = await loadPrincipal(input.actorUserId);
  assertCan(principal, "role.assign");

  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  if (name.length < 2) {
    throw new ForbiddenError("Name must be at least 2 characters");
  }
  if (!email.includes("@") || email.startsWith("@") || email.endsWith("@")) {
    throw new ForbiddenError("Enter a valid email");
  }
  if (!ROLE_KEYS.has(input.roleKey)) {
    throw new ForbiddenError("Unknown role");
  }

  const [role, brands, existingStaff] = await Promise.all([
    prisma.role.findUnique({ where: { key: input.roleKey } }),
    prisma.brand.findMany({ select: { id: true, slug: true } }),
    prisma.staffUser.findUnique({ where: { email }, select: { id: true } }),
  ]);

  if (!role) throw new ForbiddenError("Unknown role");
  if (existingStaff) {
    throw new ForbiddenError("That email already has a CMS account");
  }

  const brand =
    input.scope === "all"
      ? null
      : brands.find((item) => item.slug === input.scope);
  if (input.scope !== "all" && !brand) {
    throw new ForbiddenError("Unknown brand");
  }

  const token = newInviteToken();
  const tokenHash = hashInviteToken(token);
  const expiresAt = new Date(Date.now() + INVITE_TTL_MS);

  const invite = await prisma.$transaction(async (tx) => {
    await tx.staffInvite.deleteMany({
      where: { email, acceptedAt: null },
    });

    const created = await tx.staffInvite.create({
      data: {
        email,
        name,
        roleKey: role.key,
        brandId: brand?.id ?? null,
        tokenHash,
        expiresAt,
        invitedById: input.actorUserId,
      },
    });

    await writeAudit(
      {
        actorId: input.actorUserId,
        action: "staff.invite",
        entityType: "StaffInvite",
        entityId: created.id,
        brandId: brand?.id ?? null,
        after: { email, roleKey: role.key, scope: input.scope },
        ip: input.ip,
      },
      tx,
    );

    return created;
  });

  const url = inviteUrl(token);
  await sendAuthEmail({
    kind: "staff-invite",
    to: email,
    name,
    url,
  });

  return invite;
}

export async function acceptStaffInvite(input: {
  token: string;
  name: string;
  password: string;
}) {
  const tokenHash = hashInviteToken(input.token);
  const invite = await prisma.staffInvite.findUnique({
    where: { tokenHash },
  });

  if (!invite || invite.acceptedAt || invite.expiresAt.getTime() < Date.now()) {
    throw new ForbiddenError("This invite is invalid or has expired");
  }

  const existing = await prisma.staffUser.findUnique({
    where: { email: invite.email },
    select: { id: true },
  });
  if (existing) {
    throw new ForbiddenError("That email already has a CMS account");
  }

  const role = await prisma.role.findUnique({
    where: { key: invite.roleKey },
  });
  if (!role) throw new ForbiddenError("This invite's role no longer exists");

  const passwordHash = await hashPassword(input.password);
  const userId = randomUUID();
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.staffUser.create({
      data: {
        id: userId,
        name: input.name.trim(),
        email: invite.email,
        emailVerified: true,
        status: "ACTIVE",
        createdAt: now,
        updatedAt: now,
      },
    });

    await tx.staffAccount.create({
      data: {
        id: randomUUID(),
        accountId: userId,
        providerId: "credential",
        userId,
        password: passwordHash,
        createdAt: now,
        updatedAt: now,
      },
    });

    await tx.userRole.create({
      data: {
        userId,
        roleId: role.id,
        brandId: invite.brandId,
        grantedBy: invite.invitedById,
      },
    });

    await tx.staffInvite.update({
      where: { id: invite.id },
      data: { acceptedAt: now },
    });

    await writeAudit(
      {
        actorId: userId,
        action: "staff.invite.accept",
        entityType: "StaffInvite",
        entityId: invite.id,
        brandId: invite.brandId,
        after: { email: invite.email, roleKey: invite.roleKey },
      },
      tx,
    );
  });
}

export function isBuiltInRoleKey(value: string): value is BuiltInRoleKey {
  return ROLE_KEYS.has(value);
}
