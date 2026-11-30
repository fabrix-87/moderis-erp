import {
  getRequiredTenantId,
  getValidatedBody,
  getValidatedParams,
} from "@/helpers/validated-context";
import type { AppBindings } from "@/lib/hono-app";
import {
  listProductVariants,
  getProductVariant,
  createProductVariant,
  updateProductVariant,
  deleteProductVariant,
} from "@/services/product";
import { UnauthorizedError } from "@/utils/app-error-utils";
import { sendCreated, sendDeleted, sendSuccess } from "@/utils/response-utils";
import type {
  CreateProductVariantInput,
  ProductIdParam,
  ProductVariantDetailParams,
  UpdateProductVariantInput,
} from "@mini-erp/shared";
import type { Context } from "hono";

// ============================================================================
// PRODUCT VARIANTS
// ============================================================================

/**
 * @desc    Lists the visible variants of a product in the current tenant.
 * @route   GET /api/products/:id/variants
 * @access  Private (product:read, product:manage)
 */
export const getProductVariants = async (c: Context<AppBindings>): Promise<Response> => {
  const tenantId = getRequiredTenantId(c);
  const { id } = getValidatedParams<ProductIdParam>(c);
  const variants = await listProductVariants(tenantId, id);

  return sendSuccess(c, variants, { results: variants.length });
};

/**
 * @desc    Returns a variant belonging to the product identified by the route.
 * @route   GET /api/products/:productId/variants/:id
 * @access  Private (product:read, product:manage)
 */
export const getVariantById = async (c: Context<AppBindings>): Promise<Response> => {
  const tenantId = getRequiredTenantId(c);
  const { productId, id } = getValidatedParams<ProductVariantDetailParams>(c);

  return sendSuccess(c, await getProductVariant(tenantId, productId, id));
};

/**
 * @desc    Creates a variant for an existing product in the current tenant.
 * @route   POST /api/products/:id/variants
 * @access  Private (product:create, product:manage)
 */
export const createVariant = async (c: Context<AppBindings>): Promise<Response> => {
  const tenantId = getRequiredTenantId(c);
  const { id } = getValidatedParams<ProductIdParam>(c);
  const input = getValidatedBody<CreateProductVariantInput>(c);

  const variant = await createProductVariant(tenantId, id, input);

  return sendCreated(c, variant, "Variante creata con successo");
};

/**
 * @desc    Updates editable fields of a variant belonging to the route product.
 * @route   PUT /api/products/:productId/variants/:id
 * @access  Private (product:update, product:manage)
 */
export const updateVariant = async (c: Context<AppBindings>) => {
  const { productId, id } = getValidatedParams<ProductVariantDetailParams>(c);
  const updateData = getValidatedBody<UpdateProductVariantInput>(c);
  const tenantId = getRequiredTenantId(c);

  const variant = await updateProductVariant(tenantId, productId, id, updateData);

  return sendSuccess(c, variant, { message: "Variante aggiornata con successo" });
};

/**
 * @desc    Soft-deletes an unused variant and promotes an active default when needed.
 * @route   DELETE /api/products/:productId/variants/:id
 * @access  Private (product:delete, product:manage)
 */
export const deleteVariant = async (c: Context<AppBindings>): Promise<Response> => {
  const tenantId = getRequiredTenantId(c);
  const { productId, id } = getValidatedParams<ProductVariantDetailParams>(c);
  const user = c.get("user");

  if (!user) throw new UnauthorizedError("Autenticazione richiesta");

  await deleteProductVariant(tenantId, productId, id, user.userId);

  return sendDeleted(c);
};
