import {
  ENTITY_SEQUENCE_DEFAULT_PADDING,
  ENTITY_SEQUENCE_SEPARATOR,
} from "../constants/entity-sequence";

/**
 * Formats a business entity code using the provided prefix and sequence value.
 *
 * The numeric portion is padded with leading zeros to the configured minimum
 * length and automatically expands when the value exceeds that length.
 *
 * @param prefix - The configured business code prefix.
 * @param value - The numeric sequence value.
 * @param padding - The minimum number of numeric digits.
 * @returns The formatted business code.
 *
 * @example
 * formatEntityCode("CLI", 42);       // "CLI-0042"
 * formatEntityCode("SUP", 123, 6);   // "SUP-000123"
 * formatEntityCode("MFR", 10000);    // "MFR-10000"
 */
export function formatEntityCode(
  prefix: string,
  value: number,
  padding: number = ENTITY_SEQUENCE_DEFAULT_PADDING,
): string {
  return `${prefix}${ENTITY_SEQUENCE_SEPARATOR}${String(value).padStart(padding, "0")}`;
}
