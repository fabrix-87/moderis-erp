import {
  getRequiredTenantId,
  getValidatedBody,
  getValidatedParams,
  getValidatedQuery,
} from "@/helpers/validated-context";
import type { AppBindings } from "@/lib/hono-app";
import {
  createProductAggregate,
  getProductDetail,
  listProducts,
  updateProduct as updateProductService,
  deleteProduct as deleteProductService,
} from "@/services/product";
import { UnauthorizedError } from "@/utils/app-error-utils";
import {
  sendCreated,
  sendDeleted,
  sendPaginatedResponse,
  sendSuccess,
} from "@/utils/response-utils";
import type {
  CreateProductInput,
  ProductIdParam,
  ProductQueryInput,
  UpdateProductInput,
} from "@mini-erp/shared";
import type { Context } from "hono";

// ============================================================================
// PRODUCTS - CRUD Operations
// ============================================================================

/**
 * @desc    Lista tutti i prodotti con filtri e paginazione
 * @route   GET /api/products
 * @access  Public
 */
/** Returns a paginated list of products in the current tenant. */
export const getAllProducts = async (c: Context<AppBindings>): Promise<Response> => {
  const tenantId = getRequiredTenantId(c);
  const query = getValidatedQuery<ProductQueryInput>(c);
  const { items, total, page, limit } = await listProducts(tenantId, query);

  return sendPaginatedResponse(c, items, total, page, limit);
};

/**
 * @desc    Ottieni dettagli prodotto
 * @route   GET /api/products/:id
 * @access  Public
 */
/** Returns the catalog detail for a product in the current tenant. */
export const getProductById = async (c: Context<AppBindings>): Promise<Response> => {
  const tenantId = getRequiredTenantId(c);
  const { id } = getValidatedParams<ProductIdParam>(c);

  return sendSuccess(c, await getProductDetail(tenantId, id));
};

/**
 * @desc    Crea un nuovo prodotto
 * @route   POST /api/products
 * @access  Private (product:create, product:manage)
 */
export const createProduct = async (c: Context<AppBindings>): Promise<Response> => {
  const tenantId = getRequiredTenantId(c);
  const input = getValidatedBody<CreateProductInput>(c);
  const product = await createProductAggregate(tenantId, input);

  return sendCreated(c, product, "Prodotto creato con successo");
};

/**
 * @desc    Aggiorna un prodotto
 * @route   PUT /api/products/:id
 * @access  Private (Admin, Product Manager)
 */
export const updateProduct = async (c: Context<AppBindings>) => {
  const { id } = getValidatedParams<ProductIdParam>(c);
  const updateData = getValidatedBody<UpdateProductInput>(c);
  const tenantId = c.get("currentTenantId")!;

  const product = updateProductService(tenantId, id, updateData);

  sendSuccess(c, product, { message: "Prodotto aggiornato con successo" });
};

/**
 * @desc    Soft-deletes an eligible product and records the authenticated actor.
 * @route   DELETE /api/products/:id
 * @access  Private (Admin)
 */
export const deleteProduct = async (c: Context<AppBindings>): Promise<Response> => {
  const tenantId = getRequiredTenantId(c);
  const { id } = getValidatedParams<ProductIdParam>(c);
  const user = c.get("user");

  if (!user) throw new UnauthorizedError("Autenticazione richiesta");

  await deleteProductService(tenantId, id, user.userId);

  return sendDeleted(c);
};
