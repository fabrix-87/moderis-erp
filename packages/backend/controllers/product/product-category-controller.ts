import {
  getRequiredLanguageId,
  getRequiredTenantId,
  getValidatedBody,
  getValidatedParams,
} from "@/helpers/validated-context";
import {
  getProductCategories as getProductCategoriesService,
  addProductCategory as addProductCategoryService,
  removeProductCategory as removeProductCategoryService,
} from "@/services/product";
import type { AppBindings } from "@/lib/hono-app";
import type {
  CreateProductCategoryInput,
  ProductCategoryIdParam,
  ProductIdParam,
} from "@mini-erp/shared";
import type { Context } from "hono";
import { sendCreated, sendDeleted, sendSuccess } from "@/utils/response-utils";

// ============================================================================
// PRODUCT CATEGORIES
// ============================================================================

/**
 * @desc    Returns a list of categories of a product.
 * @route   GET /api/products/:id/categories
 * @access  Private (product:read, product:manage)
 */
export const getProductCategories = async (c: Context<AppBindings>) => {
  const tenantId = getRequiredTenantId(c);
  const { id } = getValidatedParams<ProductIdParam>(c);
  const languageId = getRequiredLanguageId(c);

  const categories = await getProductCategoriesService(id, tenantId, languageId);
  return sendSuccess(c, categories);
};

/**
 * @desc    Associa categoria al prodotto
 * @route   POST /api/products/:id/categories
 * @access  Private (product:update, product:manage)
 */
export const addProductCategory = async (c: Context<AppBindings>) => {
  const tenantId = getRequiredTenantId(c);
  const { id } = getValidatedParams<ProductIdParam>(c);
  const { categoryId } = getValidatedBody<CreateProductCategoryInput>(c);
  const languageId = getRequiredLanguageId(c);

  const newCategory = addProductCategoryService(id, tenantId, categoryId, languageId);

  return sendCreated(c, newCategory, "Categoria aggiunta con successo");
};

/**
 * @desc    Rimuovi categoria dal prodotto
 * @route   DELETE /api/products/:productId/categories/:categoryId
 * @access  Private (product:delete, product:manage)
 */
export const removeProductCategory = async (c: Context<AppBindings>) => {
  const { productId, categoryId } = getValidatedParams<ProductCategoryIdParam>(c);
  const tenantId = getRequiredTenantId(c);

  await removeProductCategoryService(tenantId, productId, categoryId);

  return sendDeleted(c);
};
