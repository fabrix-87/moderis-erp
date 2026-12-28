import { Prisma } from "@/generated/prisma/client";
import { BadRequestError, ConflictError, NotFoundError } from "@/utils/app-error-utils";
import { MAX_CATEGORY_DEPTH } from "@mini-erp/shared";

type CategoryTranslationName = {
  languageId: number;
  name: string;
};

type CategoryParentValidation = {
  depth: number | null;
  hasCycle: boolean;
  containsCategory: boolean;
  reachesRoot: boolean;
};

type CategorySubtreeValidation = {
  height: number | null;
  hasCycle: boolean;
};

/**
 * Ensures that category names are unique among siblings
 * within the same tenant and language.
 *
 * Inactive categories are included in the uniqueness check.
 *
 * @param tx - The active Prisma transaction client.
 * @param tenantId - The ID of the current tenant.
 * @param parentId - The parent category ID, or null for root categories.
 * @param translations - The translated names to validate.
 * @param excludeCategoryId - The category excluded during updates.
 * @throws ConflictError if a sibling already uses one of the names.
 */
export async function assertUniqueCategoryNames(
  tx: Prisma.TransactionClient,
  tenantId: string,
  parentId: string | null,
  translations: readonly CategoryTranslationName[],
  excludeCategoryId?: string,
): Promise<void> {
  const existing = await tx.categoryTranslation.findFirst({
    where: {
      tenantId,
      categoryId: excludeCategoryId ? { not: excludeCategoryId } : undefined,
      category: {
        tenantId,
        parentId,
      },
      OR: translations.map(({ languageId, name }) => ({
        languageId,
        name: {
          equals: name,
          mode: "insensitive",
        },
      })),
    },
    select: {
      languageId: true,
      name: true,
    },
  });

  if (existing) {
    throw new ConflictError(
      `Esiste già una categoria denominata "${existing.name}" nello stesso gruppo di categorie`,
    );
  }
}

/**
 * Validates a category's target parent within the current tenant.
 *
 * Ensures that the parent exists, prevents circular references,
 * and enforces the maximum allowed category tree depth.
 * When moving an existing category, the height of its entire
 * subtree is included in the resulting depth calculation.
 *
 * Root categories are considered to be at depth zero.
 *
 * @param tx - The active Prisma transaction client.
 * @param tenantId - The ID of the current tenant.
 * @param parentId - The target parent ID, or null for a root category.
 * @param categoryId - The existing category ID when moving a category.
 * @throws NotFoundError if the requested parent or category does not exist.
 * @throws BadRequestError if the operation creates a circular reference
 * or exceeds the maximum allowed depth.
 * @throws ConflictError if the existing hierarchy is inconsistent.
 */
export async function assertValidCategoryParent(
  tx: Prisma.TransactionClient,
  tenantId: string,
  parentId: string | null,
  categoryId?: string,
): Promise<void> {
  if (parentId === null && categoryId === undefined) return;

  if (parentId === categoryId) {
    throw new BadRequestError("Una categoria non può essere padre di sé stessa");
  }

  let targetDepth = 0;

  if (parentId !== null) {
    const [parent] = await tx.$queryRaw<CategoryParentValidation[]>`
      WITH RECURSIVE ancestors AS (
        SELECT
          c.id,
          c.parent_id,
          0 AS depth,
          ARRAY[c.id] AS path,
          FALSE AS has_cycle
        FROM categories c
        WHERE c.id = ${parentId}
          AND c.tenant_id = ${tenantId}

        UNION ALL

        SELECT
          p.id,
          p.parent_id,
          a.depth + 1,
          a.path || p.id,
          p.id = ANY(a.path)
        FROM categories p
        INNER JOIN ancestors a
          ON p.id = a.parent_id
        WHERE p.tenant_id = ${tenantId}
          AND NOT a.has_cycle
          AND a.depth < ${MAX_CATEGORY_DEPTH + 1}
      )
      SELECT
        MAX(depth) AS "depth",
        COALESCE(BOOL_OR(has_cycle), FALSE) AS "hasCycle",
        COALESCE(
          BOOL_OR(id = ${categoryId ?? null}::TEXT),
          FALSE
        ) AS "containsCategory",
        COALESCE(
          BOOL_OR(parent_id IS NULL),
          FALSE
        ) AS "reachesRoot"
      FROM ancestors
    `;

    if (!parent || parent.depth === null) {
      throw new NotFoundError("Categoria padre non trovata");
    }

    if (parent.containsCategory) {
      throw new BadRequestError(
        "Non puoi spostare una categoria all'interno di una sua sottocategoria",
      );
    }

    if (parent.hasCycle || !parent.reachesRoot) {
      throw new ConflictError("La gerarchia della categoria padre non è valida");
    }

    targetDepth = parent.depth + 1;

    if (targetDepth > MAX_CATEGORY_DEPTH) {
      throw new BadRequestError(`La profondità massima consentita è ${MAX_CATEGORY_DEPTH}`);
    }
  }

  if (categoryId !== undefined) {
    const subtreeHeight = await getCategorySubtreeHeight(tx, tenantId, categoryId);

    if (targetDepth + subtreeHeight > MAX_CATEGORY_DEPTH) {
      throw new BadRequestError(
        `Lo spostamento supererebbe la profondità massima consentita di ${MAX_CATEGORY_DEPTH}`,
      );
    }
  }
}

/**
 * Calculates the maximum descendant depth relative to a category.
 * A category without children has a subtree height of zero.
 */
async function getCategorySubtreeHeight(
  tx: Prisma.TransactionClient,
  tenantId: string,
  categoryId: string,
): Promise<number> {
  const [subtree] = await tx.$queryRaw<CategorySubtreeValidation[]>`
    WITH RECURSIVE descendants AS (
      SELECT
        c.id,
        0 AS depth,
        ARRAY[c.id] AS path,
        FALSE AS has_cycle
      FROM categories c
      WHERE c.id = ${categoryId}
        AND c.tenant_id = ${tenantId}

      UNION ALL

      SELECT
        child.id,
        d.depth + 1,
        d.path || child.id,
        child.id = ANY(d.path)
      FROM categories child
      INNER JOIN descendants d
        ON child.parent_id = d.id
      WHERE child.tenant_id = ${tenantId}
        AND NOT d.has_cycle
        AND d.depth < ${MAX_CATEGORY_DEPTH + 1}
    )
    SELECT
      MAX(depth) AS "height",
      COALESCE(BOOL_OR(has_cycle), FALSE) AS "hasCycle"
    FROM descendants
  `;

  if (!subtree || subtree.height === null) {
    throw new NotFoundError("Categoria non trovata");
  }

  if (subtree.hasCycle) {
    throw new ConflictError("La gerarchia delle sottocategorie contiene un riferimento circolare");
  }

  return subtree.height;
}
