import { prisma } from "@/config/prisma-config";
import { buildCategoryListWhere, categorySelect } from "@/helpers/category-helper";
import {
  getRequiredLanguageId,
  getRequiredTenantId,
  getValidatedBody,
  getValidatedParams,
  getValidatedQuery,
} from "@/helpers/validated-context";
import type { AppBindings } from "@/lib/hono-app";
import { NotFoundError } from "@/utils/app-error-utils";
import { sendCreated, sendPaginatedResponse, sendSuccess } from "@/utils/response-utils";
import {
  type CategoryIdParam,
  DEFAULT_LANGUAGE_ID,
  resolveTranslation,
  type CategoryQueryInput,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "@mini-erp/shared";
import { createCategory as createCategoryService } from "../services/category";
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

/**
 * @route   POST /api/categories
 * @desc    Creates a new category for the current tenant, including
 *          its translations and optional parent category.
 * @access  Protected - (category:create, category:manage).
 */
export const createCategory = async (c: Context<AppBindings>): Promise<Response> => {
  const tenantId = getRequiredTenantId(c);
  const data = getValidatedBody<CreateCategoryInput>(c);

  const category = await createCategoryService(tenantId, data);

  return sendCreated(c, category, "Category created");
};

/**
 * @route   PUT /api/categories/:id
 * @desc    Updates an existing category and its translations
 *          within the current tenant.
 * @access  Protected - (category:update, category:manage).
 */
export const updateCategory = async (c: Context<AppBindings>): Promise<Response> => {
  const tenantId = getRequiredTenantId(c);
  const { id } = getValidatedParams<CategoryIdParam>(c);
  const { translations, ...data } = getValidatedBody<UpdateCategoryInput>(c);

  const category = await prisma.category.update({
    where: { tenantId, id },
    data: {
      ...data,
      translations: translations
        ? {
            upsert: translations.map(({ languageId, ...translation }) => ({
              where: {
                categoryId_languageId: {
                  categoryId: id,
                  languageId,
                },
              },
              create: {
                languageId,
                ...translation,
              },
              update: translation,
            })),
          }
        : undefined,
    },
  });

  return sendSuccess(c, category, { message: "Category updated" });
};
