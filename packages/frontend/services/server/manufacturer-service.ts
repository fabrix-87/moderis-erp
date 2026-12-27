import { serverApi } from "@/lib/server/api";
import { DeleteApiResponse } from "@/types/api";
import { MANUFACTURER_TAGS } from "@/types/manufacturer-types";
import type {
  ManufacturerListApiResponse,
  ManufacturerSingleApiResponse,
} from "@/types/manufacturer-types";
import type {
  CreateManufacturerFormValues,
  Manufacturer,
  ManufacturerQueryInput,
  UpdateManufacturerFormValues,
} from "@mini-erp/shared";

/**
 * Fetch paginated manufacturers list.
 * @param params - Query filters and pagination
 * @param revalidate - Cache TTL in seconds (false = no cache)
 */
export async function getAllManufacturers(
  params: ManufacturerQueryInput,
  revalidate?: number | false,
): Promise<ManufacturerListApiResponse> {
  return serverApi.get<ManufacturerListApiResponse>("/products/manufacturers", {
    params,
    revalidate: revalidate ?? false,
    tags: [MANUFACTURER_TAGS.list],
    unwrapData: false,
  });
}

export async function getManufacturerById(
  id: string,
  revalidate?: number | false,
): Promise<Manufacturer> {
  return serverApi.get<Manufacturer>(`/products/manufacturers/${id}`, {
    revalidate: revalidate ?? false,
    tags: [MANUFACTURER_TAGS.detail(id)],
  });
}

// ============================================================================
// CRUD
// ============================================================================
export async function createManufacturer(
  data: CreateManufacturerFormValues,
): Promise<ManufacturerSingleApiResponse> {
  return serverApi.post<ManufacturerSingleApiResponse>("/products/manufacturers", data, {
    tags: [MANUFACTURER_TAGS.list],
    unwrapData: false,
  });
}

export async function updateManufacturer(
  data: UpdateManufacturerFormValues,
  id: string,
): Promise<ManufacturerSingleApiResponse> {
  return serverApi.put<ManufacturerSingleApiResponse>(`/products/manufacturers/${id}`, data, {
    tags: [MANUFACTURER_TAGS.detail(id), MANUFACTURER_TAGS.list],
    unwrapData: false,
  });
}

export async function toggleManufacturerActive(id: string): Promise<ManufacturerSingleApiResponse> {
  return serverApi.patch<ManufacturerSingleApiResponse>(
    `/products/manufacturers/${id}/toggle-active`,
    {},
    {
      tags: [MANUFACTURER_TAGS.detail(id), MANUFACTURER_TAGS.list],
      unwrapData: false,
    },
  );
}

export async function deleteManufacturer(id: string): Promise<DeleteApiResponse> {
  return serverApi.delete(`/products/manufacturers/${id}`, { tags: [MANUFACTURER_TAGS.list] });
}
