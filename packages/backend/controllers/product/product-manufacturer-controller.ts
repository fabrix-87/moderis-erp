import {
  getRequiredTenantId,
  getValidatedBody,
  getValidatedParams,
  getValidatedQuery,
} from "@/helpers/validated-context";
import type { AppBindings } from "@/lib/hono-app";
import {
  getManufacturers,
  createManufacturer as createManufacturerService,
  updateManufacturer as updateManufacturerService,
  deleteManufacturer as deleteManufacturerService,
  toggleManufacturerActive as toggleManufacturerActiveService,
  getManufacturer,
} from "@/services/product/product-manufacturer-service";
import { sendCreated, sendDeleted, sendSuccess } from "@/utils/response-utils";
import type {
  CreateManufacturerInput,
  ManufacturerIdParam,
  ManufacturerQueryInput,
  UpdateManufacturerInput,
} from "@mini-erp/shared";
import type { Context } from "hono";

// ============================================================================
// MANUFACTURERS
// ============================================================================

/**
 * @desc    Lista tutti i produttori
 * @route   GET /api/products/manufacturers
 * @access  Private (product:read, product:manage)
 */
export const getAllManufacturers = async (c: Context<AppBindings>) => {
  const tenantId = getRequiredTenantId(c);
  const input = getValidatedQuery<ManufacturerQueryInput>(c);

  const manufacturers = await getManufacturers(tenantId, input);

  return sendSuccess(c, manufacturers, {
    results: manufacturers.length,
  });
};

/**
 * @desc    Ottieni dettagli produttore
 * @route   GET /api/products/manufacturers/:id
 * @access  Private (product:read, product:manage)
 */
export const getManufacturerById = async (c: Context<AppBindings>) => {
  const { id } = getValidatedParams<ManufacturerIdParam>(c);
  const tenantId = getRequiredTenantId(c);

  return sendSuccess(c, await getManufacturer(tenantId, id));
};

/**
 * @desc    Create a new Manufacturer
 * @route   POST /api/products/manufacturers
 * @access  Private (product:create, product:manage)
 */
export const createManufacturer = async (c: Context<AppBindings>) => {
  const manufacturerData = getValidatedBody<CreateManufacturerInput>(c);
  const tenantId = c.get("currentTenantId")!;
  const manufacturer = await createManufacturerService(manufacturerData, tenantId);

  return sendCreated(c, manufacturer, "Produttore creato con successo");
};

/**
 * @desc    Aggiorna un produttore
 * @route   PUT /api/products/manufacturers/:id
 * @access  Private (product:update, product:manage)
 */
export const updateManufacturer = async (c: Context<AppBindings>) => {
  const { id } = getValidatedParams<ManufacturerIdParam>(c);
  const updateData = getValidatedBody<UpdateManufacturerInput>(c);
  const tenantId = getRequiredTenantId(c);

  return sendSuccess(c, await updateManufacturerService(tenantId, id, updateData), {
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
  const tenantId = getRequiredTenantId(c);

  await deleteManufacturerService(tenantId, id);
  return sendDeleted(c);
};

/**
 * Toggles the active status of a manufacturer in the current tenant.
 * Requires an authenticated request with a resolved tenant context.
 *
 * @desc Toggle the active status of a manufacturer
 * @route PATCH /api/products/manufacturers/:id/toggle-active
 * @access Protected (product:update, product:manage)
 */
export const toggleManufacturerActive = async (c: Context<AppBindings>) => {
  const { id } = getValidatedParams<ManufacturerIdParam>(c);
  const tenantId = getRequiredTenantId(c);

  return sendSuccess(c, await toggleManufacturerActiveService(tenantId, id));
};