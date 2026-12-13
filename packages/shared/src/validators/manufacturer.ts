import { z } from "zod";
import { manufacturerIdBaseSchema } from "./base";
import { limitSchema, pageSchema, queryBooleanOrAllSchema } from "./query";

// ============================================================================
// BASE SCHEMAS
// ============================================================================

// Manufacturer
export const manufacturerCustomFieldSchema = z.object({
  field: z.string().trim().min(1),
  value: z.union([z.string().trim(), z.number()]).nullish(),
});

export const manufacturerCustomFieldsSchema = z.array(manufacturerCustomFieldSchema);

const manufacturerBaseShape = {
  name: z.string().trim().min(1, "Il nome è obbligatorio"),
  active: z.boolean(),
  customFields: manufacturerCustomFieldsSchema.nullish(),
};

/**
 * Schema for creating Manufacturer
 */
export const createManufacturerSchema = z
  .object(manufacturerBaseShape)
  .extend({ active: z.boolean().default(true) })
  .strict();

/**
 * Schema for updating Manufacturer
 */
export const updateManufacturerSchema = z.object(manufacturerBaseShape).partial().strict();

// ============================================================================
// QUERY SCHEMAS
// ============================================================================

export const manufacturerQuerySchema = z.object({
  page: pageSchema,
  limit: limitSchema,
  search: z.string().nullish(),
  active: queryBooleanOrAllSchema(),
});

// ============================================================================
// PARAM SCHEMAS
// ============================================================================

export const manufacturerIdSchema = z.object({ id: manufacturerIdBaseSchema });
