import { z } from "zod";
import {
  ENTITY_SEQUENCE_TYPES,
  ENTITY_SEQUENCE_MAX_PREFIX_LENGTH,
  ENTITY_SEQUENCE_PREFIX_PATTERN,
} from "../constants/entity-sequence";

// ============================================================================
// ENTITY SEQUENCE SCHEMAS
// ============================================================================

/**
 * Supported entity types for automatic business code generation.
 */
export const entitySequenceTypeSchema = z.enum(ENTITY_SEQUENCE_TYPES);

/**
 * Validates and normalizes a business code prefix.
 * Removes surrounding whitespace and converts letters to uppercase.
 */
export const entitySequencePrefixSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(1, "Il prefisso è obbligatorio")
  .max(
    ENTITY_SEQUENCE_MAX_PREFIX_LENGTH,
    `Il prefisso può contenere al massimo ${ENTITY_SEQUENCE_MAX_PREFIX_LENGTH} caratteri`,
  )
  .regex(ENTITY_SEQUENCE_PREFIX_PATTERN, "Il prefisso può contenere solo lettere e numeri");

// ============================================================================
// ENTITY SEQUENCE UPDATE
// ============================================================================

/**
 * Validates an entity sequence configuration update.
 * Only the prefix can be modified by the tenant administrator.
 */
export const updateEntitySequenceSchema = z
  .object({
    prefix: entitySequencePrefixSchema,
  })
  .strict();

// ============================================================================
// ROUTE PARAMETERS
// ============================================================================

/**
 * Validates the entity type identifying a tenant-scoped sequence.
 */
export const entitySequenceParamsSchema = z
  .object({
    entityType: entitySequenceTypeSchema,
  })
  .strict();
