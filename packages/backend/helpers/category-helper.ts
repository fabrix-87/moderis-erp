import type { Prisma } from "@/generated/prisma/client";
import { type CategoryQueryInput } from "@mini-erp/shared";
import { getTranslationWhere, withTenantScope } from "./prisma-helper";

/**
 * Builds a tenant-scoped Prisma where clause for listing categories.
 *
 * Supports case-insensitive search across translated names, descriptions,
 * and slugs in all available languages, as well as filtering by active
 * status and parent category.
 *
 * The `hasChildren` filter considers only active direct children.
 * The `hasProducts` filter considers only directly assigned, active,
 * non-deleted products belonging to the current tenant.
 *
 * @param tenantId - The ID of the current tenant.
 * @param query - The validated category list query parameters.
 * @returns A Prisma where clause containing the applicable category filters.
 */
export function buildCategoryListWhere(
  tenantId: string,
  query: CategoryQueryInput,
): Prisma.CategoryWhereInput {
  const where: Prisma.CategoryWhereInput = {
    tenantId,
  };

  const search = query.search?.trim();

  if (search) {
    where.OR = [
      {
        translations: {
          some: {
            tenantId,
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { description: { contains: search, mode: "insensitive" } },
              { slug: { contains: search, mode: "insensitive" } },
            ],
          },
        },
      },
    ];
  }

  if (query.active !== undefined) where.active = query.active;

  if (query.hasChildren !== undefined) {
    where.children = query.hasChildren ? { some: { active: true } } : { none: { active: true } };
  }

  if (query.hasProducts !== undefined) {
    const productFilter = {
      product: withTenantScope(tenantId, { status: "ACTIVE" }),
    } satisfies Prisma.ProductCategoryWhereInput;

    where.products = query.hasProducts ? { some: productFilter } : { none: productFilter };
  }

  if (query.parentId !== undefined) where.parentId = query.parentId;

  return where;
}

/**
 * Builds the Prisma selection for category translations.
 *
 * @param languageId - Optional preferred language ID.
 * @returns Prisma relation arguments for category translations.
 */
function categoryTranslationsSelect(languageId?: number) {
  return {
    where: getTranslationWhere(languageId),
    select: {
      languageId: true,
      name: true,
      slug: true,
      description: true,
      metaTitle: true,
      metaDescription: true,
    },
  } satisfies Prisma.Category$translationsArgs;
}

export function categorySelect(languageId?: number) {
  return {
    id: true,
    code: true,
    parentId: true,
    active: true,
    position: true,
    translations: categoryTranslationsSelect(languageId),
    parent: {
      select: {
        id: true,
        translations: categoryTranslationsSelect(languageId),
      },
    },
    children: {
      select: {
        id: true,
        translations: categoryTranslationsSelect(languageId),
      },
    },
    createdAt: true,
    updatedAt: true,
  } satisfies Prisma.CategorySelect;
}
