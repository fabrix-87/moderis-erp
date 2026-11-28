import { describe, expect, it, mock, test, vi } from "bun:test";

import {
  buildProductImageStorageKey,
  buildProductImageUrl,
  createProductImageStorage,
  type ProductImageStorageClient,
} from "./product-image-storage";

const minioConfig = {
  endPoint: "localhost",
  port: 9000,
  useSsl: false,
  accessKey: "minio-access-key",
  secretKey: "minio-secret-key",
  bucketName: "erp-product-images",
  publicBaseUrl: "http://localhost:9000/erp-product-images",
} as const;

const createStorageClient = () =>
  ({
    write: vi.fn().mockResolvedValue(undefined),
    delete: vi.fn().mockResolvedValue(undefined),
  }) satisfies ProductImageStorageClient;

describe("buildProductImageStorageKey", () => {
  it("normalizes a JPEG MIME type to the jpg extension", () => {
    const key = buildProductImageStorageKey("tenant_1", "product_1", "image/jpeg");

    expect(key).toMatch(/^tenant_1\/products\/product_1\/images\/.+\.jpg$/);
  });

  it("uses the MIME-derived extension for PNG and WebP images", () => {
    expect(buildProductImageStorageKey("tenant_1", "product_1", "image/png")).toMatch(/\.png$/);

    expect(buildProductImageStorageKey("tenant_1", "product_1", "image/webp")).toMatch(/\.webp$/);
  });
});

describe("buildProductImageUrl", () => {
  it("builds a public URL without duplicated slashes", () => {
    const url = buildProductImageUrl(minioConfig, "tenant_1/products/product_1/images/a.jpg");

    expect(url).toBe(
      "http://localhost:9000/erp-product-images/tenant_1/products/product_1/images/a.jpg",
    );
  });
});

describe("createProductImageStorage", () => {
  it("uploads original files and returns storage keys and public URLs", async () => {
    const client = createStorageClient();
    const storage = createProductImageStorage(minioConfig, client);
    const file = new File(["image-bytes"], "original.jpeg", {
      type: "image/jpeg",
    });

    const uploaded = await storage.uploadProductImages("tenant_1", "product_1", [
      { file, mimeType: "image/jpeg" },
    ]);

    expect(client.write).toHaveBeenCalledTimes(1);
    expect(client.write).toHaveBeenCalledWith(
      expect.objectContaining({
        contentType: "image/jpeg",
        key: expect.stringMatching(/^tenant_1\/products\/product_1\/images\/.+\.jpg$/),
      }),
    );

    expect(uploaded).toHaveLength(1);
    expect(uploaded[0]?.mimeType).toBe("image/jpeg");
    expect(uploaded[0]?.size).toBe(file.size);
    expect(uploaded[0]?.storageKey).toMatch(/^tenant_1\/products\/product_1\/images\/.+\.jpg$/);
    expect(uploaded[0]?.publicUrl).toBe(
      `http://localhost:9000/erp-product-images/${uploaded[0]?.storageKey}`,
    );
  });

  it("deletes every uploaded object during compensation", async () => {
    const client = createStorageClient();
    const storage = createProductImageStorage(minioConfig, client);

    await storage.deleteUploadedImages([
      "tenant_1/products/product_1/images/a.jpg",
      "tenant_1/products/product_1/images/b.png",
    ]);

    expect(client.delete).toHaveBeenCalledTimes(2);
    expect(client.delete).toHaveBeenNthCalledWith(1, "tenant_1/products/product_1/images/a.jpg");
    expect(client.delete).toHaveBeenNthCalledWith(2, "tenant_1/products/product_1/images/b.png");
  });
  test("deletes already uploaded objects when a later upload fails", async () => {
    const client = createStorageClient();
    const storage = createProductImageStorage(minioConfig, client);

    const write = client.write as unknown as ReturnType<typeof mock>;

    write
      .mockImplementationOnce(async () => undefined)
      .mockImplementationOnce(async () => {
        throw new Error("Second upload failed");
      });

    const firstFile = new File(["first"], "first.jpg", {
      type: "image/jpeg",
    });

    const secondFile = new File(["second"], "second.png", {
      type: "image/png",
    });

    await expect(
      storage.uploadProductImages("tenant_1", "product_1", [
        { file: firstFile, mimeType: "image/jpeg" },
        { file: secondFile, mimeType: "image/png" },
      ]),
    ).rejects.toThrow("Second upload failed");

    expect(client.delete).toHaveBeenCalledTimes(1);
    expect(client.delete).toHaveBeenCalledWith(
      expect.stringMatching(/^tenant_1\/products\/product_1\/images\/.+\.jpg$/),
    );
  });

  test("does not fail compensation when an object deletion fails", async () => {
    const client = createStorageClient();
    const storage = createProductImageStorage(minioConfig, client);

    const write = client.write as unknown as ReturnType<typeof mock>;
    const deleteObject = client.delete as unknown as ReturnType<typeof mock>;

    write
      .mockImplementationOnce(async () => undefined)
      .mockImplementationOnce(async () => {
        throw new Error("Second upload failed");
      });

    deleteObject.mockRejectedValueOnce(new Error("Delete failed"));

    const firstFile = new File(["first"], "first.jpg", {
      type: "image/jpeg",
    });

    const secondFile = new File(["second"], "second.png", {
      type: "image/png",
    });

    await expect(
      storage.uploadProductImages("tenant_1", "product_1", [
        { file: firstFile, mimeType: "image/jpeg" },
        { file: secondFile, mimeType: "image/png" },
      ]),
    ).rejects.toThrow("Second upload failed");

    expect(client.delete).toHaveBeenCalledTimes(1);
  });
});
