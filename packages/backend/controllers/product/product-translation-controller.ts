import {
  getRequiredTenantId,
  getValidatedBody,
  getValidatedParams,
} from "@/helpers/validated-context";
import type { AppBindings } from "@/lib/hono-app";
import type {
  CreateProductTranslationInput,
  ProductIdLanguageIdParam,
  ProductIdParam,
  UpdateProductTranslationInput,
} from "@mini-erp/shared";
import type { Context } from "hono";
import {
  listProductTranslations as listProductTranslationsService,
  createProductTranslation as createProductTranslationService,
  updateProductTranslation as updateProductTranslationService,
  deleteProductTranslation as deleteProductTranslationService,
} from "@/services/product";
import { sendCreated, sendDeleted, sendSuccess } from "@/utils/response-utils";

// ============================================================================
// PRODUCT TRANSLATIONS
// ============================================================================

/**
 * @desc   List all translations for a product
 * @route  GET /api/products/:id/translations
 * @access Public
 */
export const getProductTranslations = async (c: Context<AppBindings>) => {
  const { id } = getValidatedParams<ProductIdParam>(c);
  const tenantId = getRequiredTenantId(c);

  const translations = await listProductTranslationsService(tenantId, id);

  return sendSuccess(c, translations, { results: translations.length });
};

/**
 * @desc   Create a translation for a product
 * @route  POST /api/products/:id/translations
 * @access Private (Admin, Product Manager)
 */
export const createProductTranslation = async (c: Context<AppBindings>) => {
  const { id } = getValidatedParams<ProductIdParam>(c);
  const translationData = getValidatedBody<CreateProductTranslationInput>(c);
  const tenantId = getRequiredTenantId(c);

  const translation = await createProductTranslationService(tenantId, id, translationData);

  return sendCreated(c, translation, "Traduzione creata con successo");
};

/**
 * @desc   Update a product translation
 * @route  PUT /api/products/:id/translations/:languageId
 * @access Private (Admin, Product Manager)
 */
export const updateProductTranslation = async (c: Context<AppBindings>) => {
  const { id, languageId } = getValidatedParams<ProductIdLanguageIdParam>(c);
  const updateData = getValidatedBody<UpdateProductTranslationInput>(c);
  const tenantId = getRequiredTenantId(c);

  const translation = await updateProductTranslationService(tenantId, id, languageId, updateData);

  return sendSuccess(c, translation, {
    message: "Traduzione aggiornata con successo",
  });
};

/**
 * @desc   Delete a product translation
 * @route  DELETE /api/products/:id/translations/:languageId
 * @access Private (Admin, Product Manager)
 */
export const deleteProductTranslation = async (c: Context<AppBindings>) => {
  const { id, languageId } = getValidatedParams<ProductIdLanguageIdParam>(c);
  const tenantId = getRequiredTenantId(c);

  await deleteProductTranslationService(tenantId, id, languageId);

  return sendDeleted(c);
};
