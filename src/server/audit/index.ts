import "server-only";

import type { Prisma, PrismaClient } from "@generated/prisma/client";
import { prisma } from "@/lib/prisma";

type DbClient = PrismaClient | Prisma.TransactionClient;

export type WriteAuditInput = {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  brandId?: string | null;
  before?: Prisma.InputJsonValue | null;
  after?: Prisma.InputJsonValue | null;
  reason?: string | null;
  ip?: string | null;
};

export async function writeAudit(input: WriteAuditInput, tx?: DbClient) {
  const client = tx ?? prisma;

  return client.auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      brandId: input.brandId ?? null,
      before: input.before ?? undefined,
      after: input.after ?? undefined,
      reason: input.reason ?? null,
      ip: input.ip ?? null,
    },
  });
}
