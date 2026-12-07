import { validateBody, validateParams } from "../middleware/validation-middleware";
import {
  companyContactParamsSchema,
  createCompanyContactSchema,
  updateCompanyContactSchema,
} from "@mini-erp/shared/validators";

// ============================================================================
// VALIDATION MIDDLEWARE EXPORTS
// ============================================================================

/** Validates body for POST /company-contacts */
export const validateCreateCompanyContact = validateBody(
  createCompanyContactSchema,
  "CompanyContact creation",
);

/** Validates body for PATCH /company-contacts/:contactId/:companyId */
export const validateUpdateCompanyContact = validateBody(
  updateCompanyContactSchema,
  "CompanyContact update",
);

/** Validates :contactId and :companyId route params */
export const validateCompanyContactParams = validateParams(
  companyContactParamsSchema,
  "CompanyContact params",
);
