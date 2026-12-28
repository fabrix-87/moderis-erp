import { Prisma } from "@/generated/prisma/client";

/**
 * Retrieves the next available position among sibling categories.
 *
 * @param tx - The active Prisma transaction client.
 * @param tenantId - The ID of the current tenant.
 * @param parentId - The parent category ID, or null for root categories.
 * @returns The next zero-based sibling position.
 */
export async function getNextCategoryPosition(
  tx: Prisma.TransactionClient,
  tenantId: string,
  parentId: string | null,
): Promise<number> {
  const result = await tx.category.aggregate({
    where: {
      tenantId,
      parentId,
    },
    _max: {
      position: true,
    },
  });

  return (result._max.position ?? -1) + 1;
}
