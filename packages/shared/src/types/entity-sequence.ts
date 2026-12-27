import type { z } from "zod";
import type { EntitySequenceType } from "../constants/entity-sequence";
import type {
  entitySequenceParamsSchema,
  updateEntitySequenceSchema,
} from "../validators/entity-sequence";

// ============================================================================
// ENTITY TYPES
// ============================================================================

/**
 * Tenant-scoped configuration for automatic business code generation.
 */
export type EntitySequence = {
  entityType: EntitySequenceType;
  prefix: string;
  padding: number;
  lastValue: number;
  createdAt: Date;
  updatedAt: Date;
};

// ============================================================================
// INPUT TYPES
// ============================================================================

/**
 * Input for updating an entity sequence prefix.
 */
export type UpdateEntitySequenceInput = z.infer<typeof updateEntitySequenceSchema>;

// ============================================================================
// PARAMETER TYPES
// ============================================================================

/**
 * Route parameters identifying an entity sequence.
 */
export type EntitySequenceParams = z.infer<typeof entitySequenceParamsSchema>;
