import { serverApi } from "@/lib/server/api";
import { CATEGORY_TAGS, CategoryListApiResponse } from "@/types/category-types";
import { Category, CategoryQueryInput } from "@mini-erp/shared";

/**
 * Fetch paginated categories list.
 * @param params - Query filters and pagination
 * @param revalidate - Cache TTL in seconds (false = no cache)
 */
export async function getAllCategories(
  params: CategoryQueryInput,
  revalidate?: number | false,
): Promise<CategoryListApiResponse> {
  return serverApi.get<CategoryListApiResponse>("/categories", {
    params,
    revalidate: revalidate ?? false,
    tags: [CATEGORY_TAGS.list],
    unwrapData: false,
  });
}

export async function getCategoryById(id: string, revalidate?: number | false): Promise<Category> {
  return serverApi.get<Category>(`/categories/${id}`, {
    revalidate: revalidate ?? false,
    tags: [CATEGORY_TAGS.detail(id)],
  });
}

export async function getCategoriesByProductId(
  productId: string,
  revalidate?: number | false,
): Promise<CategoryListApiResponse> {
  return serverApi.get<CategoryListApiResponse>(`/products/${productId}/categories}`, {
    revalidate: revalidate ?? false,
    tags: [CATEGORY_TAGS.byProduct(productId)],
  });
}
