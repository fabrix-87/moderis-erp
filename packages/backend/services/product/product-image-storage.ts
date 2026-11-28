import { PRODUCT_IMAGE_MIME_EXTENSIONS, type ProductImageMimeType } from "@mini-erp/shared";

import type { MinioConfig } from "@/config/minio-config";

/** Minimal object-storage contract required by the product image feature. */
export type ProductImageStorageClient = {
  write(input: { key: string; body: File; contentType: string }): Promise<void>;
  delete(key: string): Promise<void>;
};

/** A validated product image ready to be stored. */
export type ProductImageUpload = {
  readonly file: File;
  readonly mimeType: ProductImageMimeType;
};

/** Metadata returned after storing one original product image. */
export type UploadedProductImage = {
  readonly storageKey: string;
  readonly publicUrl: string;
  readonly mimeType: ProductImageMimeType;
  readonly size: number;
};

/** Storage operations for original product images. */
export type ProductImageStorage = {
  uploadProductImages(
    tenantId: string,
    productId: string,
    images: readonly ProductImageUpload[],
  ): Promise<readonly UploadedProductImage[]>;
  deleteUploadedImages(storageKeys: readonly string[]): Promise<void>;
};

/**
 * Builds a tenant-scoped, user-input-free MinIO object key.
 * @param tenantId Tenant identifier.
 * @param productId Product identifier.
 * @param mimeType Validated image MIME type.
 * @returns Deterministic storage key for the uploaded original image.
 */
export function buildProductImageStorageKey(
  tenantId: string,
  productId: string,
  mimeType: ProductImageMimeType,
): string {
  const extension = PRODUCT_IMAGE_MIME_EXTENSIONS[mimeType];
  const imageId = crypto.randomUUID();

  return `${tenantId}/products/${productId}/images/${imageId}.${extension}`;
}

/**
 * Builds the public MinIO URL for a stored product image.
 * @param config MinIO configuration.
 * @param storageKey Object key returned by the storage service.
 * @returns Public image URL without duplicated trailing slashes.
 */
export function buildProductImageUrl(
  config: Pick<MinioConfig, "publicBaseUrl" | "bucketName">,
  storageKey: string,
): string {
  const normalizedBaseUrl = config.publicBaseUrl.replace(/\/+$/, "");

  return `${normalizedBaseUrl}/${storageKey}`;
}

/**
 * Deletes the supplied object keys without failing the original operation.
 * @param client Storage client.
 * @param storageKeys Object keys to remove.
 */
async function deleteUploadedImages(
  client: ProductImageStorageClient,
  storageKeys: readonly string[],
): Promise<void> {
  await Promise.allSettled(storageKeys.map((storageKey) => client.delete(storageKey)));
}

/**
 * Creates the product image storage service.
 * @param config MinIO configuration.
 * @param client Storage client injected for testability.
 * @returns Storage service for original product images.
 */
export function createProductImageStorage(
  config: MinioConfig,
  client: ProductImageStorageClient,
): ProductImageStorage {
  return {
    async uploadProductImages(tenantId, productId, images) {
      const uploadedStorageKeys: string[] = [];
      const uploadedImages: UploadedProductImage[] = [];

      try {
        for (const image of images) {
          const storageKey = buildProductImageStorageKey(tenantId, productId, image.mimeType);

          await client.write({
            key: storageKey,
            body: image.file,
            contentType: image.mimeType,
          });

          uploadedStorageKeys.push(storageKey);

          uploadedImages.push({
            storageKey,
            publicUrl: buildProductImageUrl(config, storageKey),
            mimeType: image.mimeType,
            size: image.file.size,
          });
        }
      } catch (error) {
        await deleteUploadedImages(client, uploadedStorageKeys);

        throw error;
      }

      return uploadedImages;
    },

    async deleteUploadedImages(storageKeys) {
      await deleteUploadedImages(client, storageKeys);
    },
  };
}
