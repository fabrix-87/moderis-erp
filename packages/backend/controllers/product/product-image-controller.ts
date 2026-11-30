import { prisma } from "@/config/prisma-config";
import { withTenantScope } from "@/helpers/prisma-helper";
import {
  getRequiredTenantId,
  getValidatedBody,
  getValidatedParams,
} from "@/helpers/validated-context";
import type { AppBindings } from "@/lib/hono-app";
import { deleteProductImage, listProductImages, updateProductImage } from "@/services/product";
import { createProductImages } from "@/services/product/create-product-images";
import { sendCreated, sendDeleted, sendSuccess } from "@/utils/response-utils";
import { runSerializableTransaction } from "@/utils/serializable-transaction-utils";
import type {
  ProductIdParam,
  ProductImageIdParam,
  UpdateProductImageInput,
  UploadProductImagesInput,
} from "@mini-erp/shared";
import type { Context } from "hono";

// ============================================================================
// PRODUCT IMAGES
// ============================================================================

/**
 * @desc    Lists images of a product, excluding images bound to deleted variants.
 * @route   GET /api/products/:id/images
 * @access  Private (product:read, product:manage)
 */
export const getProductImages = async (c: Context<AppBindings>): Promise<Response> => {
  const tenantId = getRequiredTenantId(c);
  const { id } = getValidatedParams<ProductIdParam>(c);

  const images = await listProductImages(tenantId, id);

  return sendSuccess(c, images, { results: images.length });
};

/**
 * Uploads and persists original images for a product or one of its variants.
 * @route POST /api/products/:id/images
 * @access Private (product:create or product:manage)
 */
export async function createImage(c: Context<AppBindings>): Promise<Response> {
  const tenantId = getRequiredTenantId(c);
  const { id } = getValidatedParams<{ id: string }>(c);
  const input = getValidatedBody<UploadProductImagesInput>(c);

  const result = await createProductImages(tenantId, id, input);

  return sendCreated(c, {
    productId: result.productId,
    variantId: result.variantId,
    images: result.images.map(({ id, isCover, publicUrl, mimeType }) => ({
      id,
      isCover,
      imageUrl: publicUrl,
      mimeType,
    })),
  });
}

/**
 * Updates the display position of a product image.
 * @route PUT /api/products/:productId/images/:id
 * @access Private (product:update or product:manage)
 */
export async function updateImage(c: Context<AppBindings>): Promise<Response> {
  const tenantId = getRequiredTenantId(c);
  const { productId, id } = getValidatedParams<ProductImageIdParam>(c);
  const input = getValidatedBody<UpdateProductImageInput>(c);

  const image = await updateProductImage(tenantId, productId, id, input);
  return sendSuccess(c, image, { message: "Immagine aggiornata con successo" });
}

/**
 * Removes an image from the product catalog.
 * @route DELETE /api/products/:productId/images/:id
 * @access Private (product:delete or product:manage)
 */
export async function deleteImage(c: Context<AppBindings>): Promise<Response> {
  const tenantId = getRequiredTenantId(c);
  const { productId, id } = getValidatedParams<ProductImageIdParam>(c);

  await deleteProductImage(tenantId, productId, id);
  return sendDeleted(c);
}

/**
 * @desc    Imposta immagine come cover
 * @route   PATCH /api/products/:productId/images/:id/set-cover
 * @access  Private (Admin, Product Manager)
 */
export const setCoverImage = async (c: Context<AppBindings>) => {
  const tenantId = getRequiredTenantId(c);
  const { productId, id } = getValidatedParams<ProductImageIdParam>(c);

  const image = await runSerializableTransaction(prisma, async (tx) => {
    // Rimuovi cover da tutte le altre immagini
    await tx.productImage.updateMany({
      where: { productId, tenantId, isCover: true, variantId: null },
      data: { isCover: false },
    });

    // Imposta questa come cover
    return tx.productImage.update({
      where: {
        id,
        tenantId,
        productId,
        product: withTenantScope(tenantId, { id: productId }),
      },
      data: {
        isCover: true,
      },
    });
  });

  return sendSuccess(c, image, { message: "Cover impostata con successo" });
};
