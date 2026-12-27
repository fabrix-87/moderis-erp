// ============================================================================
// TYPE EXPORTS
// ============================================================================

import { z } from "zod";
import { Product } from "./product";
import {
  createManufacturerSchema,
  manufacturerCustomFieldsSchema,
  manufacturerIdSchema,
  updateManufacturerSchema,
} from "../validators";
import { manufacturerCustomFieldSchema, manufacturerQuerySchema } from "../validators/manufacturer";

// ============================================================================
// ENTITY TYPES
// ============================================================================

export type ManufacturerCustomFields = z.infer<typeof manufacturerCustomFieldsSchema>;

export type Manufacturer = {
  id: string;
  image?: string;
  code: string;
  name: string;
  active?: boolean;
  customFields?: ManufacturerCustomFields;
  createdAt?: Date;
  updatedAt?: Date;
  products?: Product[];
};

// ============================================================================
// INPUT TYPES (using z.infer)
// ============================================================================
export type CreateManufacturerInput = z.infer<typeof createManufacturerSchema>;
export type CreateManufacturerFormValues = z.input<typeof createManufacturerSchema>;
export type UpdateManufacturerInput = z.infer<typeof updateManufacturerSchema>;
export type UpdateManufacturerFormValues = z.input<typeof updateManufacturerSchema>;
export type ManufacturerCustomFieldFormValues = z.input<typeof manufacturerCustomFieldSchema>;

// ============================================================================
// QUERY TYPES (using z.infer)
// ============================================================================
export type ManufacturerQueryInput = z.infer<typeof manufacturerQuerySchema>;

// ============================================================================
// PARAM TYPES (using z.infer)
// ============================================================================
export type ManufacturerIdParam = z.infer<typeof manufacturerIdSchema>;
