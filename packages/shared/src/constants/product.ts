export const PRODUCT_TYPE = {
  STANDARD: "STANDARD",
  PACK: "PACK",
  VIRTUAL: "VIRTUAL",
  SERVICE: "SERVICE",
} as const;

export const PRODUCT_CONDITION = {
  NEW: "NEW",
  USED: "USED",
  REFURBISHED: "REFURBISHED",
} as const;

export const PRODUCT_STATUS = {
  DRAFT: "DRAFT",
  ACTIVE: "ACTIVE",
  ARCHIVED: "ARCHIVED",
} as const;

export const PRODUCT_VISIBILITY = {
  BOTH: "BOTH",
  CATALOG: "CATALOG",
  SEARCH: "SEARCH",
  NONE: "NONE",
} as const;

export const PRODUCT_PACK_STOCK_TYPE = {
  USE_PACK_STOCK_ONLY: "USE_PACK_STOCK_ONLY",
  USE_PRODUCTS_STOCK_ONLY: "USE_PRODUCTS_STOCK_ONLY",
  USE_BOTH_STOCKS: "USE_BOTH_STOCKS",
} as const;

export const PRODUCT_OUT_OF_STOCK_TYPE = {
  DENY_ORDERS: "DENY_ORDERS",
  ALLOW_ORDERS: "ALLOW_ORDERS",
  USE_DEFAULT: "USE_DEFAULT",
} as const;

export const PRODUCT_REDIRECT_TYPE = {
  NOT_FOUND: "NOT_FOUND",
  MOVED: "MOVED",
  TEMPORARY: "TEMPORARY",
} as const;

export const PRODUCT_SORT_FIELDS = ["createdAt", "updatedAt", "reference", "status"] as const;

/** Maximum number of variant axes per product (Prisma doc recommends 3). */
export const MAX_PRODUCT_VARIANT_AXES = 3;

/** Smallest strictly positive value for Decimal(15,6) quantities. */
export const MIN_POSITIVE_QUANTITY = "0.000001";

/** Maximum number of files accepted in a single product image upload. */
export const MAX_PRODUCT_IMAGE_UPLOAD_FILES = 5;

/** Maximum size in bytes of an individual product image file. */
export const MAX_PRODUCT_IMAGE_UPLOAD_FILE_BYTES = 5 * 1024 * 1024;

export const MAX_PRODUCT_REFERENCE_LENGTH = 64;

export const MAX_PRODUCT_SKU_LENGTH = 64;

/** Mapping between supported product image MIME types and normalized storage extensions. */
export const PRODUCT_IMAGE_MIME_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

export type ProductType = (typeof PRODUCT_TYPE)[keyof typeof PRODUCT_TYPE];
export type ProductCondition = (typeof PRODUCT_CONDITION)[keyof typeof PRODUCT_CONDITION];
export type ProductStatus = (typeof PRODUCT_STATUS)[keyof typeof PRODUCT_STATUS];
export type ProductVisibility = (typeof PRODUCT_VISIBILITY)[keyof typeof PRODUCT_VISIBILITY];
export type ProductRedirectType = (typeof PRODUCT_REDIRECT_TYPE)[keyof typeof PRODUCT_REDIRECT_TYPE];
export type ProductPackStockType = (typeof PRODUCT_PACK_STOCK_TYPE)[keyof typeof PRODUCT_PACK_STOCK_TYPE];
export type ProductOutOfStockType = (typeof PRODUCT_OUT_OF_STOCK_TYPE)[keyof typeof PRODUCT_OUT_OF_STOCK_TYPE];

/** Normalized storage extension for a supported product image MIME type. */
export type ProductImageMimeExtension = (typeof PRODUCT_IMAGE_MIME_EXTENSIONS)[keyof typeof PRODUCT_IMAGE_MIME_EXTENSIONS];

/** Supported product image MIME type. */
export type ProductImageMimeType = keyof typeof PRODUCT_IMAGE_MIME_EXTENSIONS;
