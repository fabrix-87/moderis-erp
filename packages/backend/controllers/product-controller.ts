import { NotFoundError, BadRequestError, ConflictError } from "../utils/app-error-utils";
import { prisma } from "../config/prisma-config";
import { Prisma } from "../generated/prisma/client";

import { sendCreated, sendDeleted, sendSuccess } from "@/utils/response-utils";

import type {
  CreateManufacturerInput,
  ManufacturerIdParam,
  ProductIdParam,
  UpdateManufacturerInput,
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
export * from "./product/product-category-controller";
export * from "./product/product-manufactur-controller";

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
