import { NotFoundError, BadRequestError, ConflictError } from "../utils/app-error-utils";
import { prisma } from "../config/prisma-config";
import { Prisma } from "../generated/prisma/client";

import { sendCreated, sendDeleted, sendSuccess } from "@/utils/response-utils";

import type {
  CreateManufacturerInput,
  CreateProductCategoryInput,
  ManufacturerIdParam,
  ProductCategoryIdParam,
  ProductIdParam,
  UpdateManufacturerInput,
  UpdateProductCategoryInput,
} from "@mini-erp/shared";
import { Context } from "hono";
import { AppBindings } from "@/lib/hono-app";
import {
  getRequiredTenantId,
  getValidatedBody,
  getValidatedParams,
} from "@/helpers/validated-context";
import { withSoftDelete, withTenantId } from "@/helpers/prisma-helper";
import { changeProductStatus } from "@/services/product";

export * from "./product/product-crud-controller";
export * from "./product/product-variant-controller";
export * from "./product/product-translation-controller";
export * from "./product/product-image-controller";

/**
 * @desc    Activates a draft product or reactivates an archived product
 * @route   POST /:id/activate
 * @access  Private (product:update, product:manage)
 */
export const activateProduct = async (c: Context<AppBindings>): Promise<Response> => {
  const tenantId = getRequiredTenantId(c);
  const { id } = getValidatedParams<ProductIdParam>(c);

  return sendSuccess(c, await changeProductStatus(tenantId, id, "activate"));
};

/**
 * @desc    Archives an active product without removing its historical references.
 * @route   POST /:id/archive
 * @access  Private (product:update, product:manage)
 */
export const archiveProduct = async (c: Context<AppBindings>): Promise<Response> => {
  const tenantId = getRequiredTenantId(c);
  const { id } = getValidatedParams<ProductIdParam>(c);

  return sendSuccess(c, await changeProductStatus(tenantId, id, "archive"));
};

// ============================================================================
// PRODUCT CATEGORIES
// ============================================================================

/**
 * @desc    Lista categorie di un prodotto
 * @route   GET /api/products/:id/categories
 * @access  Public
 */
export const getProductCategories = async (c: Context<AppBindings>) => {
  const { id } = getValidatedParams<ProductIdParam>(c);

  const categories = await prisma.productCategory.findMany({
    where: { productId: id },
    include: { category: { include: { translations: true } } },
    orderBy: { position: "asc" },
  });

  return sendSuccess(c, categories, { results: categories.length });
};

/**
 * @desc    Associa categoria al prodotto
 * @route   POST /api/products/:id/categories
 * @access  Private (Admin, Product Manager)
 */
export const addCategory = async (c: Context<AppBindings>) => {
  const { id } = getValidatedParams<ProductIdParam>(c);
  const { categoryId, position = 0 } = getValidatedBody<CreateProductCategoryInput>(c);

  // Verifica se già esiste
  const existing = await prisma.productCategory.findUnique({
    where: { productId_categoryId: { productId: id, categoryId } },
  });
  if (existing) throw new ConflictError("Categoria già associata");
  /*
  const productCategory = await prisma.productCategory.create({
    data: { productId: id, categoryId, position },
  });
*/
  const productCategory = {};
  return sendCreated(c, productCategory, "Categoria aggiunta con successo");
};

/**
 * @desc    Rimuovi categoria dal prodotto
 * @route   DELETE /api/products/:productId/categories/:categoryId
 * @access  Private (Admin, Product Manager)
 */
export const removeCategory = async (c: Context<AppBindings>) => {
  const { productId, categoryId } = getValidatedParams<ProductCategoryIdParam>(c);

  await prisma.productCategory.delete({
    where: { productId_categoryId: { productId, categoryId } },
  });

  return sendDeleted(c);
};

/**
 * @desc    Aggiorna posizione categoria
 * @route   PATCH /api/products/:productId/categories/:categoryId/position
 * @access  Private (Admin, Product Manager)
 */
export const updateCategoryPosition = async (c: Context<AppBindings>) => {
  const { productId, categoryId } = getValidatedParams<ProductCategoryIdParam>(c);
  const { position } = getValidatedBody<UpdateProductCategoryInput>(c);

  const productCategory = await prisma.productCategory.update({
    where: { productId_categoryId: { productId, categoryId } },
    data: { position },
  });

  return sendSuccess(c, productCategory, {
    message: "Posizione aggiornata con successo",
  });
};

// ============================================================================
// MANUFACTURERS
// ============================================================================

/**
 * @desc    Lista tutti i produttori
 * @route   GET /api/products/manufacturers
 * @access  Public
 */
export const getAllManufacturers = async (c: Context<AppBindings>) => {
  const manufacturers = await prisma.manufacturer.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });

  return sendSuccess(c, manufacturers, {
    results: manufacturers.length,
  });
};

/**
 * @desc    Ottieni dettagli produttore
 * @route   GET /api/products/manufacturers/:id
 * @access  Public
 */
export const getManufacturerById = async (c: Context<AppBindings>) => {
  const { id } = getValidatedParams<ManufacturerIdParam>(c);

  const manufacturer = await prisma.manufacturer.findUnique({
    where: { id },
    include: { products: { select: { id: true, reference: true } } },
  });

  if (!manufacturer) throw new NotFoundError("Produttore non trovato");

  return sendSuccess(c, manufacturer);
};

/**
 * @desc    Crea un nuovo produttore
 * @route   POST /api/products/manufacturers
 * @access  Private (Admin, Product Manager)
 */
export const createManufacturer = async (c: Context<AppBindings>) => {
  const manufacturerData = getValidatedBody<CreateManufacturerInput>(c);
  const tenantId = c.get("currentTenantId")!;

  const manufacturer = await prisma.manufacturer.create({
    data: {
      ...manufacturerData,
      tenantId,
    },
  });

  return sendCreated(c, manufacturer, "Produttore creato con successo");
};

/**
 * @desc    Aggiorna un produttore
 * @route   PUT /api/products/manufacturers/:id
 * @access  Private (Admin, Product Manager)
 */
export const updateManufacturer = async (c: Context<AppBindings>) => {
  const { id } = getValidatedParams<ManufacturerIdParam>(c);
  const updateData = getValidatedBody<UpdateManufacturerInput>(c);

  const manufacturer = await prisma.manufacturer.update({
    where: { id },
    data: updateData,
  });

  return sendSuccess(c, manufacturer, {
    message: "Produttore aggiornato con successo",
  });
};

/**
 * @desc    Elimina un produttore
 * @route   DELETE /api/products/manufacturers/:id
 * @access  Private (Admin)
 */
export const deleteManufacturer = async (c: Context<AppBindings>) => {
  const { id } = getValidatedParams<ManufacturerIdParam>(c);

  await prisma.manufacturer.delete({ where: { id } });

  return sendDeleted(c);
};

// ============================================================================
// BULK OPERATIONS
// ============================================================================

/**
 * @desc    Aggiorna multipli prodotti
 * @route   POST /api/products/bulk-update
 * @access  Private (Admin, Product Manager)
 */
export const bulkUpdateProducts = async (c: Context<AppBindings>) => {
  const { productIds, updateData } = getValidatedBody<{
    productIds: number[];
    updateData: Prisma.ProductUpdateInput;
  }>(c);
  const tenantId = c.get("currentTenantId")!;

  if (!Array.isArray(productIds) || productIds.length === 0) {
    throw new BadRequestError("Array di ID prodotti richiesto");
  }

  const result = await prisma.product.updateMany({
    where: withSoftDelete(withTenantId({ id: { in: productIds } }, tenantId)),
    data: updateData,
  });

  return sendSuccess(
    c,
    { count: result.count },
    {
      message: `${result.count} prodotti aggiornati con successo`,
    },
  );
};

/**
 * @desc    Elimina multipli prodotti
 * @route   POST /api/products/bulk-delete
 * @access  Private (Admin)
 */
export const bulkDeleteProducts = async (c: Context<AppBindings>) => {
  const { productIds } = getValidatedBody<{ productIds: number[] }>(c);
  const tenantId = c.get("currentTenantId")!;
  const { userId } = c.get("user")!;

  if (!Array.isArray(productIds) || productIds.length === 0) {
    throw new BadRequestError("Array di ID prodotti richiesto");
  }

  const result = await prisma.product.updateMany({
    where: withSoftDelete(withTenantId({ id: { in: productIds } }, tenantId)),
    data: {
      deletedAt: new Date(),
      deletedBy: userId,
    },
  });

  return sendSuccess(
    c,
    { count: result.count },
    {
      message: `${result.count} prodotti eliminati con successo`,
    },
  );
};
