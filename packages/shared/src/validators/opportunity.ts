import { z } from "zod";
import { createCuidSchema } from "./primitives/id";
import { isoDateSchema } from "./primitives/date";
import {
  customerIdBaseSchema,
  jsonValueSchema,
  languageIdBaseSchema,
  leadIdBaseSchema,
  opportunityIdBaseSchema,
  productIdBaseSchema,
  userIdSchema,
} from "./base";
import { limitSchema, pageSchema, sortOrderSchema } from "./query/pagination";
import { queryBooleanSchema, queryEnumOrAllSchema, queryNumberSchema } from "./query/params";
import { createDecimalSchema } from "./primitives";
import {
  OPPORTUNITY_SALES_STAGE,
  OPPORTUNITY_SORT_FIELDS,
  OPPORTUNITY_SOURCE,
  OPPORTUNITY_STATUS,
} from "../constants";

// ============================================================================
// ENUMS
// ============================================================================

/**
 * Opportunity Status enum
 */
export const opportunityStatusSchema = z.enum(OPPORTUNITY_STATUS);

/**
 * Sales Stage enum
 */
export const salesStageSchema = z.enum(OPPORTUNITY_SALES_STAGE);

/**
 * Opportunity Source enum
 */
export const opportunitySourceSchema = z.enum(OPPORTUNITY_SOURCE);

export const opportunitySortFieldSchema = z.enum(OPPORTUNITY_SORT_FIELDS);

// ============================================================================
// DECIMAL HELPERS
// ============================================================================

/**
 * Schema for opportunity value (15, 2)
 */
const opportunityValueSchema = createDecimalSchema(2, {
  positiveOnly: true,
  min: 0,
});

/**
 * Schema for probability (0-100)
 */
const probabilitySchema = z
  .number()
  .int("Probabilità deve essere un intero")
  .min(0, "Probabilità minima è 0")
  .max(100, "Probabilità massima è 100")
  .default(0);

// ============================================================================
// CLOSED REASON SCHEMAS
// ============================================================================

/**
 * Schema for Closed Reason ID
 */
export const closedReasonIdSchema = createCuidSchema("ID Closed Reason non valido");

/**
 * Schema for creating a Closed Reason
 */
export const createClosedReasonSchema = z
  .object({
    code: z
      .string()
      .min(1, "Codice obbligatorio")
      .max(50, "Codice max 50 caratteri")
      .trim()
      .toUpperCase(),

    isWon: z.boolean(),

    active: z.boolean().default(true),

    displayOrder: z.number().int().nonnegative().default(0),
  })
  .strict();

/**
 * Schema for updating a Closed Reason
 */
export const updateClosedReasonSchema = createClosedReasonSchema
  .omit({ code: true })
  .partial()
  .strict();

/**
 * Schema for creating a localized closed reason translation.
 */
export const createClosedReasonTranslationSchema = z
  .object({
    closedReasonId: closedReasonIdSchema,
    languageId: languageIdBaseSchema,
    name: z.string().trim().min(1, "Nome obbligatorio").max(255, "Nome max 255 caratteri"),
    description: z.string().trim().nullish(),
  })
  .strict();

/**
 * Schema for updating a localized closed reason translation.
 * The closed reason and language identifiers cannot be changed.
 */
export const updateClosedReasonTranslationSchema = createClosedReasonTranslationSchema
  .omit({
    closedReasonId: true,
    languageId: true,
  })
  .partial()
  .strict();
  
// ============================================================================
// OPPORTUNITY SCHEMAS
// ============================================================================

/**
 * Schema for proposed product item
 */
export const proposedProductSchema = z
  .object({
    productId: productIdBaseSchema,
    productName: z.string().optional(),
    quantity: createDecimalSchema(2, { positiveOnly: true, min: 0 }),
    price: createDecimalSchema(2, { positiveOnly: true, min: 0 }),
    discount: createDecimalSchema(2, { min: 0, max: 100, defaultValue: 0 }),
    total: createDecimalSchema(2, { positiveOnly: true }).optional(),
    notes: z.string().max(500).optional().nullable(),
  })
  .strict();

/**
 * Raw object shape for Opportunity fields editable by the user.
 * Does NOT include immutable FK fields (leadId, customerId) or server-computed fields.
 * Used as base for both create and update schemas.
 */
export const opportunityShape = z.object({
  title: z
    .string()
    .min(1, "Titolo è obbligatorio")
    .max(255, "Titolo non può superare 255 caratteri")
    .trim(),
  description: z.string().max(5000).optional().nullable(),

  source: opportunitySourceSchema.default("OTHER"),
  status: opportunityStatusSchema.default("OPEN"),
  stage: salesStageSchema.default("LEAD_QUALIFICATION"),

  estimatedValue: opportunityValueSchema.optional().nullable(),
  probability: probabilitySchema,
  // weightedValue rimosso: calcolato server-side, mai dal client

  expectedCloseDate: isoDateSchema(),

  assignedUserId: userIdSchema.optional().nullable(),

  proposedProducts: z.array(proposedProductSchema).optional().nullable().default([]),

  notes: z.string().trim().optional(),
  customFields: jsonValueSchema.optional().nullable(),
});

/**
 * Schema for creating an Opportunity.
 * Extends opportunityShape with immutable FK fields (leadId, customerId).
 * Application-level rule: at least one of leadId or customerId must be provided.
 */
export const createOpportunitySchema = opportunityShape
  .extend({
    leadId: leadIdBaseSchema.nullish(),
    customerId: customerIdBaseSchema.nullish(),
  })
  .strict()
  .refine((data) => !!data.leadId || !!data.customerId, {
    message: "Almeno un cliente o un lead deve essere specificato",
    path: ["customerId"],
  });

/**
 * Schema for updating an Opportunity — partial, without immutable FK fields.
 * customerId and leadId are immutable after creation.
 */
export const updateOpportunitySchema = opportunityShape.partial().strict();

/**
 * Schema for updating Opportunity stage
 */
export const updateOpportunityStageSchema = z
  .object({
    stage: salesStageSchema,
    probability: probabilitySchema.optional(),
    notes: z.string().max(1000).optional().nullable(),
  })
  .strict();

/**
 * Raw shape for status update — no refinements.
 */
const opportunityStatusShape = z.object({
  status: opportunityStatusSchema,
  closedReasonId: closedReasonIdSchema.optional().nullable(),
  closedNotes: z.string().max(1000).optional().nullable(),
  actualValue: opportunityValueSchema.optional().nullable(),
});

/**
 * Schema for updating Opportunity status — includes cross-field refinements
 * for WON/LOST validation.
 */
export const updateOpportunityStatusSchema = opportunityStatusShape
  .strict()
  .refine(
    (data) => {
      if ((data.status === "WON" || data.status === "LOST") && !data.closedReasonId) {
        return false;
      }
      return true;
    },
    {
      message: "Motivo chiusura obbligatorio per opportunità vinte o perse",
      path: ["closedReasonId"],
    },
  )
  .refine(
    (data) => {
      if (data.status === "WON" && !data.actualValue) {
        return false;
      }
      return true;
    },
    {
      message: "Valore effettivo obbligatorio per opportunità vinte",
      path: ["actualValue"],
    },
  );

/**
 * Schema for winning an Opportunity
 */
export const winOpportunitySchema = z
  .object({
    actualValue: opportunityValueSchema,
    closedReasonId: closedReasonIdSchema,
    closedNotes: z.string().max(1000).optional().nullable(),
    closedDate: isoDateSchema().optional(),
  })
  .strict();

/**
 * Schema for losing an Opportunity
 */
export const loseOpportunitySchema = z
  .object({
    closedReasonId: closedReasonIdSchema,
    closedNotes: z.string().max(1000).optional().nullable(),
    closedDate: isoDateSchema().optional(),
  })
  .strict();

/**
 * Schema per Customer ID nei parametri
 */
export const customerIdParamSchema = z.object({
  customerId: customerIdBaseSchema,
});

/**
 * Schema for bulk assigning Opportunities
 */
export const bulkAssignOpportunitiesSchema = z
  .object({
    opportunityIds: z.array(opportunityIdBaseSchema).min(1, "Seleziona almeno un'opportunità"),
    assignedUserId: userIdSchema,
  })
  .strict();

/**
 * Schema for bulk stage update
 */
export const bulkUpdateStageSchema = z
  .object({
    opportunityIds: z.array(opportunityIdBaseSchema).min(1, "Seleziona almeno un'opportunità"),
    stage: salesStageSchema,
    probability: probabilitySchema.optional(),
  })
  .strict();

// ============================================================================
// QUERY SCHEMAS
// ============================================================================

/**
 * Schema for Opportunity queries
 */
export const opportunityQuerySchema = z.object({
  page: pageSchema,
  limit: limitSchema,
  search: z.string().optional(),
  status: queryEnumOrAllSchema(opportunityStatusSchema, ["ALL"]),
  stage: queryEnumOrAllSchema(salesStageSchema, ["ALL"]),
  source: queryEnumOrAllSchema(opportunitySourceSchema, ["ALL"]),
  customerId: customerIdBaseSchema.optional(),
  leadId: leadIdBaseSchema.optional(),
  assignedUserId: userIdSchema.optional(),
  createdByUserId: userIdSchema.optional(),
  minValue: queryNumberSchema("Valore non valido")
    .pipe(z.number().nonnegative().optional())
    .optional(),
  maxValue: queryNumberSchema("Valore non valido")
    .pipe(z.number().nonnegative().optional())
    .optional(),
  minProbability: queryNumberSchema("Probabilità non valida")
    .pipe(z.number().int().min(0).max(100).optional())
    .optional(),
  maxProbability: queryNumberSchema("Probabilità non valida")
    .pipe(z.number().int().min(0).max(100).optional())
    .optional(),
  expectedCloseFrom: isoDateSchema(),
  expectedCloseTo: isoDateSchema(),
  closedFrom: isoDateSchema(),
  closedTo: isoDateSchema(),
  isStagnant: queryBooleanSchema, // Opportunities that haven't progressed
  hasActivities: queryBooleanSchema,
  sortBy: z
    .enum([
      "id",
      "title",
      "status",
      "stage",
      "estimatedValue",
      "weightedValue",
      "probability",
      "expectedCloseDate",
      "closedDate",
      "createdAt",
      "lastActivityDate",
    ])
    .default("createdAt"),
  sortOrder: sortOrderSchema,
  view: z.enum(["kanban", "table"]).nullish(),
});

/**
 * Schema for Closed Reason queries
 */
export const closedReasonQuerySchema = z.object({
  isWon: z.boolean().optional(),
  active: z.boolean().optional(),
  sortBy: z.enum(["id", "code", "displayOrder", "createdAt"]).default("displayOrder"),
  sortOrder: sortOrderSchema,
});

// ============================================================================
// PARAM SCHEMAS
// ============================================================================

export const opportunityIdParamSchema = z.object({
  id: opportunityIdBaseSchema,
});

export const closedReasonIdParamSchema = z.object({
  id: closedReasonIdSchema,
});

/**
 * Schema for Opportunity statistics filters
 */
export const opportunityStatsSchema = z.object({
  assignedUserId: userIdSchema.optional(),
  customerId: customerIdBaseSchema.optional(),
  dateFrom: isoDateSchema(),
  dateTo: isoDateSchema(),
  source: opportunitySourceSchema.optional(),
});

/**
 * Schema for sales funnel analysis
 */
export const salesFunnelAnalysisSchema = z.object({
  assignedUserId: userIdSchema.optional(),
  dateFrom: isoDateSchema(),
  dateTo: isoDateSchema(),
  groupBy: z.enum(["stage", "source", "assignedUser", "month"]).default("stage"),
});
