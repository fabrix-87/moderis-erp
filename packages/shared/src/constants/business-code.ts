/**
 * Standard business codes with alphanumeric segments
 * separated by hyphens or underscores.
 */
export const BUSINESS_CODE_PATTERN = /^[A-Z0-9]+(?:[_-][A-Z0-9]+)*$/;

/**
 * Product references and variant SKUs additionally support
 * dots as segment separators.
 */
export const PRODUCT_CODE_PATTERN = /^[A-Z0-9]+(?:[._-][A-Z0-9]+)*$/;
