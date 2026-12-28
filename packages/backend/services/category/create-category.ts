import { prisma } from "@/config/prisma-config";
import { categorySelect } from "@/helpers/category-helper";
import { runSerializableTransaction } from "@/utils/serializable-transaction-utils";
import type { CategoryListItem, CreateCategoryInput } from "@mini-erp/shared";
import { getNextCategoryPosition } from "./category-position";
import { assertUniqueCategoryNames, assertValidCategoryParent } from "./category-validation";

/**
 * Creates a category and its translations within the current tenant.
 *
 * Validates the parent hierarchy, enforces translated name uniqueness
 * among sibling categories, and assigns the next available position.
 *
 * All operations run within a serializable transaction to prevent
 * concurrent requests from assigning duplicate names or positions.
 *
 * @param tenantId - The ID of the current tenant.
 * @param data - The validated category creation data.
 * @returns The newly created category with its translations and relations.
 * @throws NotFoundError if the requested parent category does not exist.
 * @throws BadRequestError if the maximum category depth would be exceeded.
 * @throws ConflictError if a sibling category already uses a translated name
 * or the existing parent hierarchy is inconsistent.
 */
export async function createCategory(
  tenantId: string,
  data: CreateCategoryInput,
): Promise<CategoryListItem> {
  const { translations, parentId = null, ...categoryData } = data;

  return runSerializableTransaction(prisma, async (tx) => {
    await assertValidCategoryParent(tx, tenantId, parentId);
    await assertUniqueCategoryNames(tx, tenantId, parentId, translations);

    const position = await getNextCategoryPosition(tx, tenantId, parentId);

    return tx.category.create({
      data: {
        ...categoryData,
        tenantId,
        parentId,
        position,
        translations: {
          create: translations,
        },
      },
      select: categorySelect(),
    });
  });
}
