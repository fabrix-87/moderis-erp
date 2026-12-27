import { prisma } from "@/config/prisma-config";
import {
  buildCategoryListWhere,
  categorySelect,
} from "@/helpers/category-helper";
import {
  getRequiredLanguageId,
  getRequiredTenantId,
  getValidatedParams,
  getValidatedQuery,
} from "@/helpers/validated-context";
import type { AppBindings } from "@/lib/hono-app";
import { NotFoundError } from "@/utils/app-error-utils";
import { sendPaginatedResponse, sendSuccess } from "@/utils/response-utils";
import {
  type CategoryIdParam,
  DEFAULT_LANGUAGE_ID,
  resolveTranslation,
  type CategoryQueryInput,
} from "@mini-erp/shared";
import type { Context } from "hono";

/**
 * Retrieves a paginated list of categories for the current tenant.
 *
 * Supports search, filtering, sorting, and pagination. Each category
 * includes its parent and direct children with their available translations.
 * The main category translation is resolved using the requested language,
 * with a fallback to the default language.
 *
 * @route GET /api/categories
 * @access Protected - (category:read, category:manage).
 * @param c - The Hono context containing the authenticated user, tenant,
 *            language, and validated query parameters.
 * @returns A paginated response containing the matching categories
 *          and pagination metadata.
 */
export const getAllCategories = async (c: Context<AppBindings>): Promise<Response> => {
  const tenantId = getRequiredTenantId(c);
  const query = getValidatedQuery<CategoryQueryInput>(c);
  const languageId = getRequiredLanguageId(c);

  const skip = (query.page - 1) * query.limit;
  const where = buildCategoryListWhere(tenantId, query);

  const [categories, totalCount] = await Promise.all([
    prisma.category.findMany({
      where,
      select: categorySelect(languageId),
      orderBy: [{ [query.sortBy]: query.sortOrder }],
      skip,
      take: query.limit,
    }),
    prisma.category.count({ where }),
  ]);

  return sendPaginatedResponse(
    c,
    categories.map(({ translations, ...category }) => ({
      ...category,
      translation: resolveTranslation(translations, languageId, DEFAULT_LANGUAGE_ID),
    })),
    totalCount,
    query.page,
    query.limit,
  );
};

export const getCategoryById = async (c: Context<AppBindings>): Promise<Response> => {
  const tenantId = getRequiredTenantId(c);
  const languageId = getRequiredLanguageId(c);
  const { id } = getValidatedParams<CategoryIdParam>(c);

  const category = await prisma.category.findFirst({
    where: { tenantId, id },
    select: categorySelect(languageId),
  });

  if (!category) throw new NotFoundError("Category not found");

  return sendSuccess(c, {
    ...category,
    translation: resolveTranslation(category.translations, languageId, DEFAULT_LANGUAGE_ID),
  });
};
