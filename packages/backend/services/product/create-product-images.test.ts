import { beforeEach, describe, expect, mock, test } from "bun:test";

import { createProductImages } from "./create-product-images";
import type { CreateProductImagesDependencies } from "./create-product-images";
import type {
  PreparedProductImage,
  PreparedProductImageUpload,
} from "./prepare-product-image-upload";
import type { ProductImageStorage, UploadedProductImage } from "./product-image-storage";
import { ProductImageMimeExtension, ProductImageMimeType } from "@mini-erp/shared";

const tenantId = "c000000000000000000000001";
const productId = "c000000000000000000000002";
const variantId = "c000000000000000000000003";
const existingCoverId = "c000000000000000000000004";

type TransactionClient = {
  product: {
    findFirst: (query: unknown) => Promise<unknown>;
  };
  productImage: {
    aggregate: (query: unknown) => Promise<unknown>;
    create: (input: unknown) => Promise<unknown>;
  };
};

type PrismaClientMock = {
  $transaction: (callback: (tx: TransactionClient) => Promise<unknown>) => Promise<unknown>;
};

const prismaMock: PrismaClientMock = {
  $transaction: mock(async () => undefined),
};

mock.module("@/config/prisma-config", () => ({
  prisma: prismaMock,
}));

function createPreparedImage(mimeType: ProductImageMimeType): PreparedProductImage {
  const extension = mimeType.split("/")[1] as ProductImageMimeExtension;

  return {
    file: new File(["image-bytes"], `image.${extension}`, {
      type: mimeType,
    }),
    metadata: {
      format: extension,
      mimeType,
      width: 1,
      height: 1,
    },
  };
}

function createPreparedUpload(input: {
  variantId?: string;
  hasExistingCover: boolean;
  images: readonly PreparedProductImage[];
}): PreparedProductImageUpload {
  return {
    tenantId,
    productId,
    variantId: input.variantId,
    assignCoverToFirstImage: input.variantId === undefined && !input.hasExistingCover,
    images: [...input.images],
  };
}

function createUploadedImages(images: readonly PreparedProductImage[]): UploadedProductImage[] {
  return images.map((image, index) => {
    const extension = image.metadata.mimeType.split("/")[1];
    const storageKey = `${tenantId}/products/${productId}/images/image-${index}.${extension}`;

    return {
      storageKey,
      publicUrl: `http://localhost:9000/erp-product-images/${storageKey}`,
      mimeType: image.metadata.mimeType,
      size: image.file.size,
    };
  });
}

function createStorageMock(uploadedImages: readonly UploadedProductImage[]): ProductImageStorage {
  return {
    uploadProductImages: mock(async () => uploadedImages),
    deleteUploadedImages: mock(async () => undefined),
  };
}

function createDependencies(input: {
  prepared: PreparedProductImageUpload;
  storage: ProductImageStorage;
}): CreateProductImagesDependencies {
  return {
    prepareProductImageUpload: mock(async () => input.prepared),
    productImageStorage: input.storage,
  };
}

function createTransactionMock(input: { hasExistingCover: boolean; maxPosition?: number }) {
  const createdImages: Array<{
    id: string;
    isCover: boolean;
    storageKey: string;
    mimeType: string;
    position: number;
    variantId: string | undefined;
  }> = [];

  const transactionClient: TransactionClient = {
    product: {
      findFirst: mock(async () => ({
        id: productId,
        images: input.hasExistingCover ? [{ id: existingCoverId }] : [],
      })),
    },
    productImage: {
      aggregate: mock(async () => ({
        _max: {
          position: input.maxPosition ?? null,
        },
      })),
      create: mock(async (query: unknown) => {
        const index = createdImages.length;
        const data = (query as { data: Record<string, unknown> }).data;

        const createdImage = {
          id: `image-${index}`,
          isCover: Boolean(data.isCover),
          storageKey: String(data.storageKey),
          mimeType: String(data.mimeType),
          position: Number(data.position),
          variantId: data.variantId === undefined ? undefined : String(data.variantId),
        };

        createdImages.push(createdImage);

        return createdImage;
      }),
    },
  };

  prismaMock.$transaction = mock(async (callback) => callback(transactionClient));

  return {
    transactionClient,
    createdImages,
  };
}

beforeEach(() => {
  prismaMock.$transaction = mock(async () => undefined);
});

describe("createProductImages", () => {
  test("assigns the product cover to the first image when no cover exists", async () => {
    const prepared = createPreparedUpload({
      hasExistingCover: false,
      images: [createPreparedImage("image/jpeg"), createPreparedImage("image/png")],
    });

    const uploadedImages = createUploadedImages(prepared.images);
    const storage = createStorageMock(uploadedImages);
    const dependencies = createDependencies({ prepared, storage });
    const { createdImages } = createTransactionMock({
      hasExistingCover: false,
      maxPosition: 2,
    });

    const result = await createProductImages(
      tenantId,
      productId,
      {
        files: prepared.images.map((image) => image.file),
      },
      dependencies,
    );

    expect(result.productId).toBe(productId);
    expect(result.variantId).toBeUndefined();
    expect(result.images).toHaveLength(2);

    expect(result.images[0]?.id).toBe("image-0");
    expect(result.images[0]?.isCover).toBe(true);
    expect(result.images[0]?.storageKey).toBe(uploadedImages[0]?.storageKey);
    expect(result.images[0]?.publicUrl).toBe(uploadedImages[0]?.publicUrl);
    expect(result.images[0]?.mimeType).toBe("image/jpeg");

    expect(result.images[1]?.id).toBe("image-1");
    expect(result.images[1]?.isCover).toBe(false);
    expect(result.images[1]?.storageKey).toBe(uploadedImages[1]?.storageKey);
    expect(result.images[1]?.publicUrl).toBe(uploadedImages[1]?.publicUrl);
    expect(result.images[1]?.mimeType).toBe("image/png");

    expect(createdImages[0]?.isCover).toBe(true);
    expect(createdImages[0]?.position).toBe(3);
    expect(createdImages[1]?.isCover).toBe(false);
    expect(createdImages[1]?.position).toBe(4);

    expect(storage.uploadProductImages).toHaveBeenCalledTimes(1);
    expect(storage.uploadProductImages).toHaveBeenCalledWith(tenantId, productId, [
      {
        file: prepared.images[0]?.file,
        mimeType: "image/jpeg",
      },
      {
        file: prepared.images[1]?.file,
        mimeType: "image/png",
      },
    ]);
    expect(storage.deleteUploadedImages).not.toHaveBeenCalled();
  });

  test("does not assign another product cover when one already exists", async () => {
    const prepared = createPreparedUpload({
      hasExistingCover: true,
      images: [createPreparedImage("image/jpeg")],
    });

    const uploadedImages = createUploadedImages(prepared.images);
    const storage = createStorageMock(uploadedImages);
    const dependencies = createDependencies({ prepared, storage });
    const { createdImages } = createTransactionMock({
      hasExistingCover: true,
    });

    const result = await createProductImages(
      tenantId,
      productId,
      {
        files: prepared.images.map((image) => image.file),
      },
      dependencies,
    );

    expect(result.images[0]?.isCover).toBe(false);
    expect(createdImages[0]?.isCover).toBe(false);
    expect(storage.deleteUploadedImages).not.toHaveBeenCalled();
  });

  test("never assigns a product cover for a variant upload", async () => {
    const prepared = createPreparedUpload({
      variantId,
      hasExistingCover: false,
      images: [createPreparedImage("image/webp")],
    });

    const uploadedImages = createUploadedImages(prepared.images);
    const storage = createStorageMock(uploadedImages);
    const dependencies = createDependencies({ prepared, storage });
    const { createdImages } = createTransactionMock({
      hasExistingCover: false,
    });

    const result = await createProductImages(
      tenantId,
      productId,
      {
        variantId,
        files: prepared.images.map((image) => image.file),
      },
      dependencies,
    );

    expect(result.variantId).toBe(variantId);
    expect(result.images[0]?.isCover).toBe(false);

    expect(createdImages[0]?.isCover).toBe(false);
    expect(createdImages[0]?.variantId).toBe(variantId);
  });

  test("starts positions after the highest existing position", async () => {
    const prepared = createPreparedUpload({
      hasExistingCover: true,
      images: [createPreparedImage("image/jpeg"), createPreparedImage("image/png")],
    });

    const uploadedImages = createUploadedImages(prepared.images);
    const storage = createStorageMock(uploadedImages);
    const dependencies = createDependencies({ prepared, storage });
    const { createdImages } = createTransactionMock({
      hasExistingCover: true,
      maxPosition: 7,
    });

    await createProductImages(
      tenantId,
      productId,
      {
        files: prepared.images.map((image) => image.file),
      },
      dependencies,
    );

    expect(createdImages[0]?.position).toBe(8);
    expect(createdImages[1]?.position).toBe(9);
  });

  test("deletes uploaded objects when the database transaction fails", async () => {
    const prepared = createPreparedUpload({
      hasExistingCover: false,
      images: [createPreparedImage("image/jpeg")],
    });

    const uploadedImages = createUploadedImages(prepared.images);
    const storage = createStorageMock(uploadedImages);
    const dependencies = createDependencies({ prepared, storage });

    prismaMock.$transaction = mock(async () => {
      throw new Error("Database transaction failed");
    });

    await expect(
      createProductImages(
        tenantId,
        productId,
        {
          files: prepared.images.map((image) => image.file),
        },
        dependencies,
      ),
    ).rejects.toThrow("Database transaction failed");

    expect(storage.deleteUploadedImages).toHaveBeenCalledTimes(1);
    expect(storage.deleteUploadedImages).toHaveBeenCalledWith([uploadedImages[0]?.storageKey]);
  });

  test("does not delete objects when the storage upload fails", async () => {
    const prepared = createPreparedUpload({
      hasExistingCover: false,
      images: [createPreparedImage("image/jpeg"), createPreparedImage("image/png")],
    });

    const uploadedImages = createUploadedImages(prepared.images);
    const storage = createStorageMock(uploadedImages);

    const uploadProductImages = storage.uploadProductImages as unknown as ReturnType<typeof mock>;

    uploadProductImages.mockImplementationOnce(async () => {
      throw new Error("Storage upload failed");
    });

    const dependencies = createDependencies({ prepared, storage });

    await expect(
      createProductImages(
        tenantId,
        productId,
        {
          files: prepared.images.map((image) => image.file),
        },
        dependencies,
      ),
    ).rejects.toThrow("Storage upload failed");

    expect(storage.deleteUploadedImages).not.toHaveBeenCalled();
  });
});
