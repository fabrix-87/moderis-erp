// packages/shared/src/validators/forms/company-form.ts
import { z } from "zod";

import { countryCodeBaseSchema, jsonValueSchema, userIdSchema } from "../base";
import { createCuidSchema, createIdSchema } from "../primitives/id";
import {
  eoriNumberSchema,
  fiscalCodeSchema,
  internationalVatIdSchema,
  sdiCodeSchema,
  vatNumberSchema,
} from "../business/italian-codes";
import { emailSchema, phoneSchema, urlSchema } from "../primitives/string";
import { companyStatusSchema, companyTypeEntitySchema } from "../company";
import {
  customerTypeSchema,
  customerPrioritySchema,
  customerSegmentSchema,
  creditCheckStatusSchema,
  customerSizeSchema,
} from "../customer";
import { supplierRatingSchema } from "../supplier";
import { createNestedAddressSchema } from "../address";
import { toOptionalField } from "../utils";
import { toNumberSchema } from "../primitives";
import { nestedBankAccountsSchema } from "../bank";

/**
 * Flat Zod schema for the company form UI.
 * Combines company base fields + customer-specific + supplier-specific fields.
 * All entity-specific fields are optional/nullable to support both modes.
 * This schema is UI-driven (flat shape) and is NOT the API contract.
 * Use company-mapper.ts to transform into the appropriate API payload.
 */
export const companyFormSchema = z.object({
  // ── Company base ──────────────────────────────────────────────
  companyName: z
    .string()
    .min(1, "La ragione sociale è obbligatoria")
    .max(255, "Il nome non può superare 255 caratteri")
    .trim(),
  tradeName: z.string().max(255).optional().nullable(),
  legalForm: z.string().max(100).optional().nullable(),
  status: companyStatusSchema.default("ACTIVE"),
  entityType: companyTypeEntitySchema.default("JURIDICAL"),

  vatNumber: vatNumberSchema(),
  taxCode: fiscalCodeSchema(),
  sdiCode: sdiCodeSchema(),
  pec: toOptionalField(emailSchema()),
  vatId: internationalVatIdSchema(),
  eoriNumber: eoriNumberSchema(),

  countryCode: countryCodeBaseSchema.default("IT"),
  mainEmail: emailSchema().optional().nullable(),
  mainPhone: phoneSchema.optional().nullable(),
  mainWebsite: urlSchema(false, 255).optional().nullable(),
  assignedUserId: userIdSchema.optional().nullable(),
  customFields: jsonValueSchema.optional().nullable(),

  legalAddress: createNestedAddressSchema,

  // ── Customer fields ───────────────────────────────────────────
  parentCustomerId: createCuidSchema("Parent Customer ID non valido").optional().nullable(),
  priority: customerPrioritySchema.default("MEDIUM"),
  segment: customerSegmentSchema.default("STANDARD"),
  size: customerSizeSchema.default("SMALL"),
  type: customerTypeSchema.default("CUSTOMER"),
  creditStatus: creditCheckStatusSchema.default("PENDING"),
  defaultPriceListId: createCuidSchema("Price List ID non valido").optional().nullable(),
  customerTaxRuleId: createIdSchema("Tax Rule ID non valido").optional().nullable(),
  paymentMethodId: createCuidSchema("Payment Method ID non valido").optional().nullable(),

  // ── Supplier fields ───────────────────────────────────────────
  parentSupplierId: createCuidSchema("Parent Supplier ID non valido").optional().nullable(),
  paymentTerms: z.string().max(100).optional().nullable(),
  bankAccounts: nestedBankAccountsSchema.default([]),
  leadTimeDays: toNumberSchema({ min: 0, required: true }), 
  transportCost: toNumberSchema(),  
  rating: supplierRatingSchema.default(5).optional().nullable(),
  supplierTaxRuleId: createIdSchema("Supplier Tax Rule ID non valido").optional().nullable(),

  // ── Shared commercial ─────────────────────────────────────────
  creditLimit: toNumberSchema(),
});
