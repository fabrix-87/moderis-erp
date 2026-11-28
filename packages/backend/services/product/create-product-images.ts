import { prisma } from "@/config/prisma-config";
import { withSoftDelete, withTenantScope } from "@/helpers/prisma-helper";
import {
  createProductImageStorage,
  type ProductImageStorage,
  type UploadedProductImage,
} from "./product-image-storage";
import {
  prepareProductImageUpload,
  type PreparedProductImageUpload,
} from "./prepare-product-image-upload";
import { InternalServerError } from "@/utils/app-error-utils";
import type { ProductImageMimeType, UploadProductImagesInput } from "@mini-erp/shared";
import { createMinioS3Client, getMinioConfig } from "@/config/minio-config";
import { createMinioProductImageStorageClient } from "./product-image-storage-client";

/** A product image persisted after a successful upload. */
export type CreatedProductImage = {
  id: string;
  isCover: boolean;
  storageKey: string;
  publicUrl: string;
  mimeType: string;
};

/** Result of a successful product image upload batch. */
export type CreateProductImagesResult = {
  productId: string;
  variantId: string | undefined;
  images: CreatedProductImage[];
};

/** Dependencies injected for testability. */
export type CreateProductImagesDependencies = {
  prepareProductImageUpload: typeof prepareProductImageUpload;
  productImageStorage: ProductImageStorage;
};

/**
 * Creates the default product image storage dependencies.
 * @returns Production dependencies for the product image upload service.
 */
export function createDefaultProductImageDependencies(): CreateProductImagesDependencies {
  const productImageStorage = createProductImageStorage(
    // The concrete MinIO configuration and Bun client are injected by the caller.
    // This keeps the service testable and avoids a hidden runtime dependency.
    undefined as never,
    undefined as never,
  );

  return {
    prepareProductImageUpload,
    productImageStorage,
  };
}

/**
 * Creates the production MinIO-backed product image storage.
 * @returns Storage service for original product images.
 */
export function createProductionProductImageStorage(): ProductImageStorage {
  const config = getMinioConfig();
  const client = createMinioS3Client(config);

  return createProductImageStorage(config, createMinioProductImageStorageClient(client));
}

/**
 * Uploads original product images and persists their metadata atomically.
 * @param tenantId Tenant identifier.
 * @param productId Product identifier.
 * @param input Validated upload input.
 * @param dependencies Optional dependencies for testing.
 * @returns The persisted product images.
 */
export async function createProductImages(
  tenantId: string,
  productId: string,
  input: UploadProductImagesInput,
  dependencies?: Partial<CreateProductImagesDependencies>,
): Promise<CreateProductImagesResult> {
  const prepared = await (dependencies?.prepareProductImageUpload ?? prepareProductImageUpload)(
    tenantId,
    productId,
    input,
  );

  const storage = dependencies?.productImageStorage ?? createProductionProductImageStorage();

  const uploadedImages = await uploadImages(prepared, storage);

  try {
    return await persistProductImages(prepared, uploadedImages);
  } catch (error) {
    await storage.deleteUploadedImages(uploadedImages.map((image) => image.storageKey));

    throw error;
  }
}

/**
 * Uploads every prepared original image in a single storage batch.
 * @param prepared Preflight result.
 * @param storage Product image storage service.
 * @returns Uploaded image metadata in the same order as the input images.
 */
async function uploadImages(
  prepared: PreparedProductImageUpload,
  storage: ProductImageStorage,
): Promise<readonly UploadedProductImage[]> {
  return storage.uploadProductImages(
    prepared.tenantId,
    prepared.productId,
    prepared.images.map((image) => ({
      file: image.file,
      mimeType: image.metadata.mimeType,
    })),
  );
}

/**
 * Persists uploaded product images inside a database transaction.
 * @param prepared Preflight result.
 * @param uploadedImages Images uploaded to object storage.
 * @returns Persisted product images.
 */
async function persistProductImages(
  prepared: PreparedProductImageUpload,
  uploadedImages: readonly UploadedProductImage[],
): Promise<CreateProductImagesResult> {
  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findFirst({
      where: withSoftDelete(withTenantScope(prepared.tenantId, { id: prepared.productId })),
      select: {
        id: true,
        images: {
          where: { isCover: true },
          select: { id: true },
          take: 1,
        },
      },
    });

    if (!product) {
      throw new InternalServerError("Product disappeared during image upload");
    }

    const shouldAssignProductCover =
      prepared.variantId === undefined && product.images.length === 0;

    const maxPosition = await tx.productImage.aggregate({
      where: withTenantScope(prepared.tenantId, {
        productId: prepared.productId,
      }),
      _max: {
        position: true,
      },
    });

    const firstPosition = (maxPosition._max.position ?? -1) + 1;

    const createdImages = await Promise.all(
      uploadedImages.map((uploadedImage, index) =>
        tx.productImage.create({
          data: {
            tenantId: prepared.tenantId,
            productId: prepared.productId,
            variantId: prepared.variantId,
            imageUrl: uploadedImage.publicUrl,
            storageKey: uploadedImage.storageKey,
            imageType: "extra",
            position: firstPosition + index,
            isCover: shouldAssignProductCover && index === 0,
            width: prepared.images[index]?.metadata.width,
            height: prepared.images[index]?.metadata.height,
            fileSize: uploadedImage.size,
            mimeType: uploadedImage.mimeType,
          },
        }),
      ),
    );

    return {
      productId: prepared.productId,
      variantId: prepared.variantId,
      images: createdImages.map((image, index) => ({
        id: image.id,
        isCover: image.isCover,
        storageKey: image.storageKey,
        publicUrl: uploadedImages[index]?.publicUrl ?? "",
        mimeType: image.mimeType ?? "",
      })),
    };
  });
}
