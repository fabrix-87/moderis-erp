"use server";

import { type ActionResult, withAuth } from "@/lib/server/action";
import { manufacturerRevalidation } from "@/lib/server/revalidate";
import {
  createManufacturer,
  deleteManufacturer,
  toggleManufacturerActive,
  updateManufacturer,
} from "@/services/server/manufacturer-service";
import type {
  CreateManufacturerFormValues,
  Manufacturer,
  UpdateManufacturerFormValues,
} from "@mini-erp/shared";

// ============================================================================
// Server Actions
// ============================================================================

export async function createManufacturerAction(
  data: CreateManufacturerFormValues,
): Promise<ActionResult<Manufacturer>> {
  return withAuth(async () => {
    const response = await createManufacturer(data);
    manufacturerRevalidation.list();
    return response.data;
  }, "product:create");
}

export async function updateManufacturerAction(
  data: CreateManufacturerFormValues,
  id: string,
): Promise<ActionResult<Manufacturer>> {
  return withAuth(async () => {
    const response = await updateManufacturer(data, id);
    manufacturerRevalidation.manufacturer(id);
    return response.data;
  }, "product:update");
}

export async function toggleManufacturerActiveAction(
  id: string,
): Promise<ActionResult<Manufacturer>> {
  return withAuth(async () => {
    const response = await toggleManufacturerActive(id);
    manufacturerRevalidation.manufacturer(id);
    return response.data;
  }, "product:update");
}

export async function deleteManufacturerAction(id: string): Promise<ActionResult<void>> {
  return withAuth(async () => {
    await deleteManufacturer(id);
    manufacturerRevalidation.manufacturer(id);
    return;
  }, "product:delete");
}
