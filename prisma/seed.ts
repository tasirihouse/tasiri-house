import "dotenv/config";

import { createHash, randomBytes } from "node:crypto";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";
import {
  BUILT_IN_ROLES,
  PERMISSION_KEYS,
} from "../src/server/auth/permissions";
import { sendAuthEmail } from "../src/server/email/deliver";
import { seedCatalogue } from "./seed-catalogue";

const adapter = new PrismaNeon({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

const DEFAULT_THEME = {
  primary: "#000000",
  secondary: "#ffffff",
  fontFamily: "system-ui",
};

async function upsertBrands() {
  const brands = [
    { slug: "eko", name: "EKO TV" },
    { slug: "city", name: "The City TV" },
  ] as const;

  for (const brand of brands) {
    await prisma.brand.upsert({
      where: { slug: brand.slug },
      update: { name: brand.name },
      create: {
        slug: brand.slug,
        name: brand.name,
        themeConfig: DEFAULT_THEME,
        status: "ACTIVE",
      },
    });
  }
}

async function upsertPermissions() {
  for (const key of PERMISSION_KEYS) {
    await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key },
    });
  }
}

async function syncBuiltInRoles() {
  const permissions = await prisma.permission.findMany();
  const permissionByKey = new Map(permissions.map((p) => [p.key, p.id]));

  for (const roleDef of BUILT_IN_ROLES) {
    const role = await prisma.role.upsert({
      where: { key: roleDef.key },
      update: {
        name: roleDef.name,
        description: roleDef.description,
        system: true,
      },
      create: {
        key: roleDef.key,
        name: roleDef.name,
        description: roleDef.description,
        system: true,
      },
    });

    const desiredIds = roleDef.permissions
      .map((key) => permissionByKey.get(key))
      .filter((id): id is string => Boolean(id));

    await prisma.rolePermission.deleteMany({
      where: {
        roleId: role.id,
        permissionId: { notIn: desiredIds },
      },
    });

    for (const permissionId of desiredIds) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: { roleId: role.id, permissionId },
        },
        update: {},
        create: { roleId: role.id, permissionId },
      });
    }
  }
}

async function ensureCmsBootstrapInvite() {
  const email = process.env.SEED_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  if (!email) {
    console.log(
      "SEED_SUPER_ADMIN_EMAIL not set — skipping CMS bootstrap invite.",
    );
    return;
  }

  const staff = await prisma.staffUser.findUnique({ where: { email } });
  if (staff) {
    console.log(`CMS account already exists for ${email}.`);
    return;
  }

  const pending = await prisma.staffInvite.findFirst({
    where: { email, acceptedAt: null, expiresAt: { gt: new Date() } },
  });
  if (pending) {
    console.log(`A CMS invite for ${email} is already pending.`);
    return;
  }

  const token = randomBytes(32).toString("base64url");
  await prisma.staffInvite.create({
    data: {
      email,
      name: "Platform admin",
      roleKey: "super_admin",
      tokenHash: createHash("sha256").update(token).digest("hex"),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  const base = (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.BETTER_AUTH_URL ||
    "http://localhost:3008"
  ).replace(/\/$/, "");
  const url = `${base}/cms/accept-invite?token=${token}`;
  const sent = await sendAuthEmail({
    kind: "staff-invite",
    to: email,
    name: "Platform admin",
    url,
  });
  console.log(
    `CMS invite emailed to ${email} via ${sent.mode}${sent.id ? ` (${sent.id})` : ""}.\n${url}`,
  );
}

async function main() {
  await upsertBrands();
  await upsertPermissions();
  await syncBuiltInRoles();
  await ensureCmsBootstrapInvite();
  await seedCatalogue(prisma);
  console.log("Seed complete.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
