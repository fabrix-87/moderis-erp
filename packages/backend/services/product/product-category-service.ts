import { prisma } from "@/config/prisma-config";
import { withTenantScope } from "@/helpers/prisma-helper";
import { ConflictError, NotFoundError } from "@/utils/app-error-utils";
import {
  DEFAULT_LANGUAGE_ID,
  resolveTranslation,
  type ProductCategoryListItem,
} from "@mini-erp/shared";

function productCategorySelect(languageId: number) {
  return {
    productId: true,
    categoryId: true,
    position: true,
    category: {
      select: {
        id: true,
        parentId: true,
        active: true,
        translations: {
          where: {
            languageId: {
              in: [languageId, DEFAULT_LANGUAGE_ID],
            },
          },
          select: {
            languageId: true,
            name: true,
            slug: true,
            description: true,
          },
        },
      },
    },
  };
}

/**
 * Retrieves the active categories assigned to a product, ordered by position.
 * Resolves category translations using the requested language with a default-language fallback.
 *
 * @param productId - The ID of the product.
 * @param tenantId - The ID of the tenant owning the product.
 * @param languageId - The ID of the preferred language.
 * @returns The product's active categories with their resolved translations.
 */
export async function getProductCategories(
  productId: string,
  tenantId: string,
  languageId: number,
): Promise<ProductCategoryListItem[]> {
  const items = await prisma.productCategory.findMany({
    where: {
      productId,
      tenantId,
      product: withTenantScope(tenantId, { id: productId }),
      category: { active: true },
    },
    select: productCategorySelect(languageId),
    orderBy: { position: "asc" },
  });

  return items.map(({ category, ...item }) => ({
    ...item,
    category: {
      id: category.id,
      parentId: category.parentId,
      active: category.active,
      translation: resolveTranslation(category.translations, languageId, DEFAULT_LANGUAGE_ID),
    },
  }));
}

/**
 * Assigns a category to a product and places it at the end of the category list.
 * Only active categories belonging to the same tenant can be assigned.
 *
 * @param productId - The ID of the product.
 * @param tenantId - The ID of the tenant owning the product.
 * @param categoryId - The ID of the category to assign.
 * @param languageId - The ID of the preferred language.
 * @returns The newly created product-category assignment with its resolved translation.
 * @throws ConflictError If the category is already assigned to the product.
 * @throws NotFoundError If the product or category does not exist or the category is inactive.
 */
export async function addProductCategory(
  productId: string,
  tenantId: string,
  categoryId: string,
  languageId: number,
): Promise<ProductCategoryListItem> {
  const [existingAssignment, existingProduct, existingCategory] = await Promise.all([
    prisma.productCategory.findUnique({
      where: {
        productId_categoryId: { productId, categoryId },
      },
      select: { position: true },
    }),
    prisma.product.findUnique({
      where: { tenantId_id: { id: productId, tenantId }, deletedAt: null },
      select: { id: true },
    }),
    prisma.category.findUnique({
      where: { tenantId_id: { id: categoryId, tenantId } },
      select: { id: true, active: true },
    }),
  ]);

  if (existingAssignment) throw new ConflictError("Categoria già associata");
  if (!existingProduct) throw new NotFoundError("Product not found");
  if (!existingCategory || !existingCategory.active) {
    throw new NotFoundError("Category not found");
  }

  const maxPosition = await prisma.productCategory.aggregate({
    where: withTenantScope(tenantId, { productId }),
    _max: { position: true },
  });

  const position = (maxPosition._max.position ?? -1) + 1;

  const { category, ...productCategory } = await prisma.productCategory.create({
    data: { productId, categoryId, position, tenantId },
    select: productCategorySelect(languageId),
  });

  return {
    ...productCategory,
    category: {
      id: category.id,
      parentId: category.parentId,
      active: category.active,
      translation: resolveTranslation(category.translations, languageId, DEFAULT_LANGUAGE_ID),
    },
  };
}

/**
 * Removes a category assignment from a product.
 *
 * @param tenantId - The ID of the tenant owning the product.
 * @param productId - The ID of the product.
 * @param categoryId - The ID of the category to remove.
 * @throws NotFoundError If the category is not assigned to the product.
 */
export async function removeProductCategory(
  tenantId: string,
  productId: string,
  categoryId: string,
): Promise<void> {
  const result = await prisma.productCategory.deleteMany({
    where: {
      productId,
      categoryId,
      tenantId,
      product: withTenantScope(tenantId, { id: productId }),
    },
  });

  if (result.count === 0) {
    throw new NotFoundError("Categoria non associata al prodotto");
  }
}
