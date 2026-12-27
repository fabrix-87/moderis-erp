import { validateBody, validateParams, validateQuery } from "@/middleware/validation-middleware";
import {
  categoryIdParamSchema,
  categoryQuerySchema,
  createCategorySchema,
  updateCategorySchema,
} from "@mini-erp/shared";

export const validateCategoryQuery = validateQuery(categoryQuerySchema, "Category query");
export const validateCategoryId = validateParams(categoryIdParamSchema, "Category ID");
export const validateCreateCategory = validateBody(createCategorySchema, "Category creation");
export const validateUpdateCategory = validateBody(updateCategorySchema, "Category creation");
