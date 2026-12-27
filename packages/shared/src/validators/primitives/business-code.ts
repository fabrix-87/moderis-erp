import { z } from "zod";
import { BUSINESS_CODE_PATTERN } from "../../constants";

type BusinessCodeSchemaOptions = {
  maxLength: number;
  pattern?: RegExp;
  requiredMessage?: string;
  invalidMessage?: string;
};

/**
 * Creates a reusable schema for manually assigned business codes.
 *
 * Normalizes the input by removing surrounding whitespace and
 * converting letters to uppercase before validating its format.
 *
 * @param options - Length constraints, format and validation messages.
 * @returns A Zod string schema for normalized business codes.
 */
export function createBusinessCodeSchema({
  maxLength,
  pattern = BUSINESS_CODE_PATTERN,
  requiredMessage = "Codice obbligatorio",
  invalidMessage = "Formato del codice non valido",
}: BusinessCodeSchemaOptions): z.ZodString {
  return z
    .string({ error: requiredMessage })
    .trim()
    .toUpperCase()
    .min(1, requiredMessage)
    .max(maxLength, `Il codice non può superare ${maxLength} caratteri`)
    .regex(pattern, invalidMessage);
}
