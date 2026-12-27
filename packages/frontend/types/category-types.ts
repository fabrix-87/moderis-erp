import { ApiResponse, Category, PaginatedResponse } from "@mini-erp/shared";

export type CategoryListApiResponse = PaginatedResponse<Category>;
export type CategorySingleApiResponse = ApiResponse<Category>;

export const CATEGORY_TAGS = {
  list: "categories-list",
  detail: (id: string): string => `category-${id}`,
  byProduct: (productId: string): string => `product-categories-${productId}`,
} as const;
