import type { S3Client } from "bun";

import type { ProductImageStorageClient } from "./product-image-storage";

/**
 * Creates a MinIO-backed implementation of the product image storage client.
 * @param client Bun S3 client created by the shared MinIO configuration.
 * @returns Storage client compatible with the product image service.
 */
export function createMinioProductImageStorageClient(client: S3Client): ProductImageStorageClient {
  return {
    async write({ key, body, contentType }) {
      await client.write(key, body, {
        type: contentType,
      });
    },

    async delete(key) {
      await client.delete(key);
    },
  };
}
