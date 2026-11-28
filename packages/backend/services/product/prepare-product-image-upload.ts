import { prisma } from "@/config/prisma-config";
import { Prisma } from "@/generated/prisma/client";
import { withTenantScope } from "@/helpers/prisma-helper";
import { readProductImageMetadata } from "@/helpers/product-image-content-helper";
import { NotFoundError } from "@/utils/app-error-utils";
import type { ProductImageMetadata } from "@/helpers/product-image-content-helper";
import type { UploadProductImagesInput } from "@mini-erp/shared";

/** An original upload file paired with metadata detected from its header. */
export type PreparedProductImage = {
  file: File;
  metadata: ProductImageMetadata;
};

/** A batch ready for the upload phase, scoped to one product or variant. */
export type PreparedProductImageUpload = {
  tenantId: string;
  productId: string;
  variantId: string | undefined;
  /** Whether the first uploaded image may become the product cover. Variant uploads never assign a product cover. */
  assignCoverToFirstImage: boolean;
  images: PreparedProductImage[];
};

type ProductCoverLookup = { images: { id: string }[] };
type ProductWithoutVariant = ProductCoverLookup & { id: string };
type ProductWithVariant = ProductCoverLookup & {
  variants: { id: string }[];
};

type ProductLookupResult = ProductWithoutVariant | ProductWithVariant | null;

type FindProduct = (query: Prisma.ProductFindFirstArgs) => Promise<ProductLookupResult>;

/**
 * Executes the preflight lookup with the requested projection.
 *
 * Prisma cannot infer `ProductGetPayload<T>` from a generic `findFirst` call,
 * so the default adapter narrows the runtime result to the projection supplied
 * by the caller.
 */
const findProductWithPrisma: FindProduct = async (query) =>
  prisma.product.findFirst(query) as Promise<ProductLookupResult>;

/**
 * Checks the upload target and reads metadata for every original file.
 * Expects a validated multipart payload and does not write to storage or the database.
 */
export async function prepareProductImageUpload(
  tenantId: string,
  productId: string,
  input: UploadProductImagesInput,
  findProduct: FindProduct = findProductWithPrisma,
): Promise<PreparedProductImageUpload> {
  const { variantId, files } = input;
  const productWhere = withTenantScope(tenantId, { id: productId });

  const isVariantUpload = variantId !== undefined;

  const productQuery = {
    where: productWhere,
    select: {
      images: {
        where: { isCover: true },
        select: { id: true },
        take: 1,
      },
    },
  };

  const variantQuery = {
    where: productWhere,
    select: {
      images: {
        where: { isCover: true },
        select: { id: true },
        take: 1,
      },
      variants: {
        where: withTenantScope(tenantId, { id: variantId }),
        select: { id: true },
      },
    },
  };

  const product = await findProduct(isVariantUpload ? variantQuery : productQuery);

  if (!product) {
    throw new NotFoundError("Prodotto non trovato");
  }

  if (isVariantUpload && (!("variants" in product) || product.variants.length === 0)) {
    throw new NotFoundError("Variante non trovata");
  }

  const assignCoverToFirstImage = !isVariantUpload && product.images.length === 0;

  const images: PreparedProductImage[] = [];

  for (const file of files) {
    const metadata = await readProductImageMetadata(file);
    images.push({ file, metadata });
  }

  return { tenantId, productId, variantId, assignCoverToFirstImage, images };
}
