import { serverApi } from "@/lib/server/api";
import { MANUFACTURER_TAGS } from "@/types/manufacturer-types";
import type { ManufacturerListApiResponse } from "@/types/manufacturer-types";
import { ManufacturerQueryInput } from "@mini-erp/shared";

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
