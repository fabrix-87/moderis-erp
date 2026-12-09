import { ApiResponse, Manufacturer, PaginatedResponse } from "@mini-erp/shared";

export type ManufacturerListApiResponse = PaginatedResponse<Manufacturer>;
export type ManufacturerSingleApiResponse = ApiResponse<Manufacturer>;

export const MANUFACTURER_TAGS = {
  list: "manufacturers-list",
  detail: (id: string): string => `manufacturer-${id}`,
} as const;
