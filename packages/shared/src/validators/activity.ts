import { z } from "zod";

import {
  activityIdBaseSchema,
  contactIdBaseSchema,
  customerIdBaseSchema,
  jsonValueSchema,
  leadIdBaseSchema,
  opportunityIdBaseSchema,
  supplierIdBaseSchema,
  userIdSchema,
} from "./base";
import { isoDateSchema } from "./primitives/date";
import { createCuidSchema, createIdSchema, positiveNumbersSchema } from "./primitives/id";
import { limitSchema, pageSchema, sortOrderSchema } from "./query/pagination";
import { queryBooleanOrAllSchema, queryBooleanSchema, queryEnumOrAllSchema } from "./query/params";
import { emailSchema } from "./primitives/string";
import {
  ACTIVITY_OUTCOME,
  ACTIVITY_PARTECIPANT_ROLE,
  ACTIVITY_PARTECIPANT_STATUS,
  ACTIVITY_PRIORITY,
  ACTIVITY_SORT_FIELDS,
  ACTIVITY_STATUS,
  ACTIVITY_TYPE,
} from "../constants";

// ============================================================================
// ENUMS
// ============================================================================

export const activityTypeSchema = z.enum(ACTIVITY_TYPE);
export const activityStatusSchema = z.enum(ACTIVITY_STATUS);
export const activityPrioritySchema = z.enum(ACTIVITY_PRIORITY);
export const activityOutcomeSchema = z.enum(ACTIVITY_OUTCOME);
export const participantStatusSchema = z.enum(ACTIVITY_PARTECIPANT_STATUS);
export const activitySortFieldsSchema = z.enum(ACTIVITY_SORT_FIELDS);
export const participantRoleSchema = z.enum(ACTIVITY_PARTECIPANT_ROLE);

// ============================================================================
// ACTIVITY SCHEMAS
// ============================================================================

/**
 * Schema base per una Activity
 */
const activityBaseSchema = z.object({
  // Tipo e priorità
  type: activityTypeSchema,
  status: activityStatusSchema.default("SCHEDULED"),
  priority: activityPrioritySchema.default("MEDIUM"),
  outcome: activityOutcomeSchema.optional().nullable(),

  // Informazioni base
  subject: z
    .string()
    .min(1, "Il subject è obbligatorio")
    .max(255, "Il subject non può superare 255 caratteri")
    .trim(),
  description: z.string().default(""),
  location: z.string().max(255).optional().nullable(),

  // Date e durata
  scheduledStart: isoDateSchema({ required: true, message: "Data inizio non valida" }),
  scheduledEnd: isoDateSchema({ message: "Data fine non valida" }).nullish(),
  actualStart: isoDateSchema({ message: "Data inizio effettiva non valida" }).nullish(),
  actualEnd: isoDateSchema({ message: "Data fine effettiva non valida" }).nullish(),
  duration: positiveNumbersSchema.optional().nullable(),

  // Promemoria
  reminderMinutes: positiveNumbersSchema.optional().nullable(),
  reminderSent: z.boolean().default(false),

  // Relazioni
  supplierId: supplierIdBaseSchema.optional().nullable(),
  customerId: customerIdBaseSchema.optional().nullable(),
  contactId: contactIdBaseSchema.optional().nullable(),
  opportunityId: opportunityIdBaseSchema.optional().nullable(),
  leadId: leadIdBaseSchema.nullable(),

  // Follow-up
  followUpActivityId: activityIdBaseSchema.optional().nullable(),

  // Allegati e note
  attachments: jsonValueSchema.nullish(),
  internalNotes: z.string().optional().nullable(),
  result: z.string().optional().nullable(),
  customFields: jsonValueSchema.optional().nullable(),
});

/**
 * Schema per la creazione di una Activity
 */
export const createActivitySchema = activityBaseSchema
  .extend({
    // Utente assegnato (obbligatorio)
    assignedUserId: userIdSchema,
  })
  .strict()
  .superRefine((data, ctx) => {
    // 1. Validazione: scheduledStart > ora attuale
    if (data.scheduledStart) {
      const startDate = new Date(data.scheduledStart);
      if (!isNaN(startDate.getTime()) && startDate <= new Date()) {
        ctx.addIssue({
          code: "custom",
          message: "La data di inizio deve essere futura rispetto a ora",
          path: ["scheduledStart"],
        });
      }
    }
    // 2. Validazione: scheduledEnd > scheduledStart
    if (data.scheduledStart && data.scheduledEnd) {
      const startDate = new Date(data.scheduledStart);
      const endDate = new Date(data.scheduledEnd);

      if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime()) && endDate <= startDate) {
        ctx.addIssue({
          code: "custom",
          message: "La data di fine deve essere successiva alla data di inizio",
          path: ["scheduledEnd"],
        });
      }
    }
  });

/**
 * Schema per l'aggiornamento di una Activity
 */
export const updateActivitySchema = activityBaseSchema.partial().strict();

/**
 * Schema per la validazione dell'ID activity
 */
export const activityIdSchema = z.object({
  id: activityIdBaseSchema,
});

export const activityIdAsActivityIdSchema = z.object({
  activityId: activityIdBaseSchema,
});

/**
 * Schema per query parameters
 */
export const activityQuerySchema = z
  .object({
    page: pageSchema,
    limit: limitSchema,
    search: z.string().optional().nullable(),

    // Filtri
    type: queryEnumOrAllSchema(activityTypeSchema),
    status: queryEnumOrAllSchema(activityStatusSchema),
    priority: queryEnumOrAllSchema(activityPrioritySchema),
    outcome: queryEnumOrAllSchema(activityOutcomeSchema),

    supplierId: supplierIdBaseSchema.optional().nullable(),
    customerId: customerIdBaseSchema.optional().nullable(),
    opportunityId: opportunityIdBaseSchema.optional().nullable(),
    assignedUserId: userIdSchema.optional().nullable(),
    leadId: leadIdBaseSchema.optional().nullable(),

    // Filtri data
    startDate: isoDateSchema({ message: "Data inizio non valida" }),
    endDate: isoDateSchema({ message: "Data fine non valida" }),

    // Filtri speciali
    overdue: queryBooleanOrAllSchema(),
    hasFollowUpActivity: queryBooleanOrAllSchema(),
    myActivities: queryBooleanOrAllSchema(),

    sortBy: activitySortFieldsSchema.default("scheduledStart"),
    sortOrder: sortOrderSchema,
  })
  .partial({
    startDate: true,
    endDate: true,
    supplierId: true,
    customerId: true,
    opportunityId: true,
    assignedUserId: true,
  })
  .strict();

/**
 * Schema per aggiornare lo status
 */
export const updateActivityStatusSchema = z
  .object({
    status: activityStatusSchema,
    outcome: activityOutcomeSchema.optional().nullable(),
    result: z.string().optional().nullable(),
    actualStart: z.iso.datetime().optional().nullable(),
    actualEnd: z.iso.datetime().optional().nullable(),
  })
  .strict();

/**
 * Schema per completare un'attività con opzione di creare follow-up activity
 */
export const completeActivitySchema = z
  .object({
    outcome: activityOutcomeSchema,
    result: z.string().optional().nullable(),
    internalNotes: z.string().optional().nullable(),
    // If provided, a follow-up Activity will be created automatically
    followUp: z
      .object({
        type: activityTypeSchema,
        subject: z.string().min(1).max(255).trim(),
        scheduledStart: isoDateSchema({ required: true, message: "Data inizio non valida" }),
        assignedUserId: userIdSchema.optional(), // default: stessa persona
        priority: activityPrioritySchema.default("MEDIUM"),
        duration: positiveNumbersSchema.optional().nullable(),
        description: z.string().optional().nullable(),
      })
      .optional()
      .nullable(),
  })
  .strict();

// ============================================================================
// ACTIVITY PARTICIPANT SCHEMAS
// ============================================================================

/**
 * Schema per aggiungere un partecipante
 */
export const createActivityParticipantSchema = z
  .object({
    activityId: activityIdBaseSchema,

    // Uno dei tre deve essere presente
    userId: userIdSchema.optional().nullable(),
    contactId: contactIdBaseSchema.optional().nullable(),

    // Per partecipanti esterni
    externalEmail: emailSchema().optional().nullable(),
    externalName: z.string().max(255).optional().nullable(),

    status: participantStatusSchema.default("INVITED"),
    role: participantRoleSchema.default("OPTIONAL"),
    notes: z.string().optional().nullable(),
  })
  .strict()
  .refine(
    (data) => {
      // Almeno uno tra userId, contactId o externalEmail deve essere presente
      return data.userId || data.contactId || data.externalEmail;
    },
    {
      message: "Specificare almeno un partecipante (userId, contactId o externalEmail)",
      path: ["userId"],
    },
  );

/**
 * Schema per aggiornare un partecipante
 */
export const updateActivityParticipantSchema = z
  .object({
    status: participantStatusSchema.optional(),
    role: participantRoleSchema.optional(),
    notes: z.string().optional().nullable(),
  })
  .strict();

/**
 * Schema per la validazione dell'ID participant
 */
export const activityParticipantIdSchema = z.object({
  id: createCuidSchema("ID partecipante non valido"),
});

// ============================================================================
// ACTIVITY TEMPLATE SCHEMAS
// ============================================================================

/**
 * Schema per la creazione di un Activity Template
 */
export const createActivityTemplateSchema = z
  .object({
    name: z.string().min(1, "Il nome è obbligatorio").max(255).trim(),
    description: z.string().optional().nullable(),

    type: activityTypeSchema,
    priority: activityPrioritySchema.default("MEDIUM"),

    defaultDuration: positiveNumbersSchema,
    defaultSubject: z.string().max(255).trim(),
    defaultDescription: z.string().optional().nullable(),

    checklist: jsonValueSchema.optional().nullable(), 
    active: z.boolean().default(true),
  })
  .strict();

/**
 * Schema per l'aggiornamento di un Activity Template
 */
export const updateActivityTemplateSchema = createActivityTemplateSchema.partial().strict();

/**
 * Schema per la validazione dell'ID template
 */
export const activityTemplateIdSchema = z.object({
  id: createIdSchema("ID template non valido"),
});

/**
 * Schema per creare activity da template
 */
export const createActivityFromTemplateSchema = z
  .object({
    templateId: createIdSchema("ID template obbligatorio"),
    scheduledStart: isoDateSchema({
      required: true,
      message: "Data inizio obbligatoria",
    }),
    scheduledEnd: isoDateSchema().optional().nullable(),

    // Override opzionali
    subject: z.string().max(255).optional().nullable(),
    description: z.string().optional().nullable(),

    // Relazioni obbligatorie
    supplierId: supplierIdBaseSchema,
    customerId: customerIdBaseSchema,
    opportunityId: opportunityIdBaseSchema,
    assignedUserId: userIdSchema,
  })
  .strict()
  .refine(
    (data) => {
      return data.supplierId || data.customerId || data.opportunityId;
    },
    {
      message: "Almeno una relazione è obbligatoria",
      path: ["customerId"],
    },
  );

/**
 * Schema per query activity template
 */
export const activityTemplateQuerySchema = z.object({
  active: queryBooleanSchema,
  type: activityTypeSchema,
  sortBy: z.enum(["name"]),
  sortOrder: sortOrderSchema,
});

/**
 * Schema per le statistiche utente
 */
export const activityStatsSchema = z.object({
  startDate: isoDateSchema(),
  endDate: isoDateSchema(),
  userId: userIdSchema.optional(),
});

// ============================================================================
// BULK OPERATIONS
// ============================================================================

/**
 * Schema per operazioni bulk
 */
export const bulkActivityActionSchema = z
  .object({
    activityIds: z.array(activityIdBaseSchema).min(1, "Almeno un ID è obbligatorio"),
    action: z.enum(["complete", "cancel", "delete", "reassign"]),

    // Campi opzionali in base all'azione
    assignedUserId: userIdSchema.optional(), // Per reassign
    outcome: activityOutcomeSchema.optional(), // Per complete
    result: z.string().optional().nullable(), // Per complete
  })
  .strict();
