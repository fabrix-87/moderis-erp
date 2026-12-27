import type { Prisma } from "@/generated/prisma/client";
import {
  ENTITY_SEQUENCE_DEFAULTS,
  ENTITY_SEQUENCE_TYPES,
  formatEntityCode,
  type EntitySequenceType,
} from "@mini-erp/shared";

/**
 * Builds the default entity sequence configuration for a new tenant.
 *
 * Intended for nested creation within a Prisma tenant write operation.
 *
 * @returns The default sequence configuration for each supported entity type.
 */
export function getDefaultEntitySequences(): Prisma.EntitySequenceCreateWithoutTenantInput[] {
  return ENTITY_SEQUENCE_TYPES.map((entityType) => ({
    entityType,
    ...ENTITY_SEQUENCE_DEFAULTS[entityType],
  }));
}

/**
 * Generates the next sequential business code for a tenant-scoped entity.
 *
 * Atomically increments the entity counter within the caller's transaction.
 * The numeric portion is padded to the configured minimum length and
 * automatically expands when the counter exceeds that length.
 *
 * @param tx - The active Prisma transaction client.
 * @param tenantId - The ID of the current tenant.
 * @param entityType - The entity type whose sequence must be incremented.
 * @returns The generated business code.
 */
export async function generateEntityCode(
  tx: Prisma.TransactionClient,
  tenantId: string,
  entityType: EntitySequenceType,
): Promise<string> {
  const { prefix, padding, lastValue } = await tx.entitySequence.update({
    where: {
      tenantId_entityType: {
        tenantId,
        entityType,
      },
    },
    data: {
      lastValue: {
        increment: 1,
      },
    },
    select: {
      prefix: true,
      padding: true,
      lastValue: true,
    },
  });

  return formatEntityCode(prefix, lastValue, padding);
}
