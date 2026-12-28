import { createCategory, getAllCategories, getCategoryById, updateCategory } from "@/controllers/category-controller";
import { createHonoApp } from "@/lib/hono-app";
import { authorize } from "@/middleware/auth-middleware";
import { requireTenantScope } from "@/middleware/tenant-scope-middleware";
import { validateCategoryId, validateCategoryQuery, validateCreateCategory, validateUpdateCategory } from "@/validators/category-validator";

const categoryRoutes = createHonoApp();

/**
 * @route   GET /api/categories
 * @desc    Retrieves a paginated list of categories for the current tenant,
 *          supporting search, filtering, and sorting.
 * @access  Protected - (category:read, category:manage).
 */
categoryRoutes.get(
  "/",
  authorize(["category:read", "category:manage"]),
  requireTenantScope,
  validateCategoryQuery,
  getAllCategories,
);

/**
 * @route   GET /api/categories/:id
 * @desc    Retrieves a single category by its ID within the current tenant.
 * @access  Protected - (category:read, category:manage).
 */
categoryRoutes.get(
  "/:id",
  authorize(["category:read", "category:manage"]),
  requireTenantScope,
  validateCategoryId,
  getCategoryById,
);

/**
 * @route   POST /api/categories
 * @desc    Creates a new category for the current tenant, including
 *          its translations and optional parent category.
 * @access  Protected - (category:create, category:manage).
 */
categoryRoutes.post(
  "/",
  authorize(["category:create", "category:manage"]),
  requireTenantScope,
  validateCreateCategory,
  createCategory,
);

/**
 * @route   PUT /api/categories/:id
 * @desc    Updates an existing category and its translations
 *          within the current tenant.
 * @access  Protected - (category:update, category:manage).
 */
categoryRoutes.put(
  "/:id",
  authorize(["category:update", "category:manage"]),
  requireTenantScope,
  validateCategoryId,
  validateUpdateCategory,
  updateCategory,
);

/**
 * @route   DELETE /api/categories/:id
 * @desc    Deletes an existing category by its ID within the current tenant.
 * @access  Protected - (category:delete, category:manage).
 */
categoryRoutes.delete(
  "/:id",
  authorize(["category:delete", "category:manage"]),
  requireTenantScope,
  validateCategoryId,
  //deleteCategory,
);

export default categoryRoutes;
