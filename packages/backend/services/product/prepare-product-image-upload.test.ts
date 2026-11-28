import { describe, expect, mock, test } from "bun:test";
import { BadRequestError, NotFoundError } from "../../utils/app-error-utils";
import { prepareProductImageUpload } from "./prepare-product-image-upload";

const tenantId = "c000000000000000000000001";
const productId = "c000000000000000000000002";
const variantId = "c000000000000000000000003";

const productWhere = { id: productId, tenantId, deletedAt: null };
const variantWhere = { id: variantId, tenantId, deletedAt: null };

type FindProduct = NonNullable<Parameters<typeof prepareProductImageUpload>[3]>;

function stubProduct<
  T extends
    | { images: { id: string }[]; id: string }
    | { images: { id: string }[]; variants: { id: string }[] },
>(result: T | null) {
  const findProduct: FindProduct = async () => result;

  return mock(findProduct);
}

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
      where: variantWhere,
      select: { id: true },
    },
  },
};

async function readFixture(name: string, type: string): Promise<File> {
  const url = new URL(`../../helpers/fixtures/product-images/${name}`, import.meta.url);

  return new File([await Bun.file(url).arrayBuffer()], name, { type });
}

describe("prepareProductImageUpload", () => {
  test("prepares all original files in input order without a variant", async () => {
    const findFirst = stubProduct({ id: productId, images: [] });
    const files = [
      await readFixture("pixel.jpg", "image/jpeg"),
      await readFixture("pixel.png", "image/png"),
      await readFixture("pixel.webp", "image/webp"),
    ];

    const result = await prepareProductImageUpload(tenantId, productId, { files }, findFirst);

    expect(findFirst.mock.calls).toEqual([[productQuery]]);
    expect(result).toMatchObject({ tenantId, productId });
    expect(result.variantId).toBeUndefined();
    expect(result.images).toHaveLength(files.length);
    expect(result.images.map(({ metadata }) => metadata.mimeType)).toEqual([
      "image/jpeg",
      "image/png",
      "image/webp",
    ]);

    for (const [index, file] of files.entries()) {
      expect(result.images[index]?.file).toBe(file);
    }
  });

  test("rejects a product outside the lookup scope before parsing files", async () => {
    const findFirst = stubProduct(null);
    const invalidFile = new File(["not an image"], "fake.png", {
      type: "image/png",
    });

    await expect(
      prepareProductImageUpload(tenantId, productId, { files: [invalidFile] }, findFirst),
    ).rejects.toBeInstanceOf(NotFoundError);

    expect(findFirst.mock.calls).toEqual([[productQuery]]);
  });

  test("prepares a batch for a variant selected through its product", async () => {
    const findFirst = stubProduct({ variants: [{ id: variantId }], images: [] });
    const file = await readFixture("pixel.webp", "image/webp");

    const result = await prepareProductImageUpload(
      tenantId,
      productId,
      { variantId, files: [file] },
      findFirst,
    );

    expect(findFirst.mock.calls).toEqual([[variantQuery]]);
    expect(result.variantId).toBe(variantId);
    expect(result.images).toHaveLength(1);
    expect(result.images[0]?.file).toBe(file);
  });

  test("rejects a variant outside the product's scoped relation", async () => {
    const findFirst = stubProduct({ variants: [], images: [] });
    const invalidFile = new File(["not an image"], "fake.png", {
      type: "image/png",
    });

    await expect(
      prepareProductImageUpload(
        tenantId,
        productId,
        { variantId, files: [invalidFile] },
        findFirst,
      ),
    ).rejects.toThrow("Variante non trovata");

    expect(findFirst.mock.calls).toEqual([[variantQuery]]);
  });

  test("rejects the entire batch when the second file is invalid", async () => {
    const findFirst = stubProduct({ id: productId, images: [] });
    const validFile = await readFixture("pixel.jpg", "image/jpeg");
    const invalidFile = new File(["not an image"], "fake.png", {
      type: "image/png",
    });

    await expect(
      prepareProductImageUpload(
        tenantId,
        productId,
        { files: [validFile, invalidFile] },
        findFirst,
      ),
    ).rejects.toBeInstanceOf(BadRequestError);

    expect(findFirst.mock.calls).toEqual([[productQuery]]);
  });

  test("does not assign a cover when the product already has one", async () => {
    const findFirst = stubProduct({
      id: productId,
      images: [{ id: "c000000000000000000000004" }],
    });

    const file = await readFixture("pixel.jpg", "image/jpeg");

    const result = await prepareProductImageUpload(
      tenantId,
      productId,
      { files: [file] },
      findFirst,
    );

    expect(result.assignCoverToFirstImage).toBe(false);
  });
});
