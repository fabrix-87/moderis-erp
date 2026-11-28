import { describe, expect, test } from "bun:test";
import { BadRequestError } from "../utils/app-error-utils";
import { readProductImageMetadata } from "./product-image-content-helper";

const fixtures = [
  ["pixel.jpg", "jpeg", "image/jpeg"],
  ["pixel.png", "png", "image/png"],
  ["pixel.webp", "webp", "image/webp"],
] as const;

async function readFixture(name: string, declaredMimeType: string): Promise<File> {
  const url = new URL(`./fixtures/product-images/${name}`, import.meta.url);
  const bytes = await Bun.file(url).arrayBuffer();

  return new File([bytes], name, { type: declaredMimeType });
}

describe("readProductImageMetadata", () => {
  test.each(fixtures)(
    "reads format, MIME type, and dimensions from %s",
    async (name, format, mimeType) => {
      const file = await readFixture(name, mimeType);

      expect(await readProductImageMetadata(file)).toEqual({
        format,
        mimeType,
        width: 1,
        height: 1,
      });
    },
  );

  test("rejects text declared as PNG", async () => {
    const file = new File(["not an image"], "fake.png", { type: "image/png" });

    expect(readProductImageMetadata(file)).rejects.toBeInstanceOf(BadRequestError);
  });

  test("rejects a valid JPEG declared as PNG", async () => {
    const file = await readFixture("pixel.jpg", "image/png");

    expect(readProductImageMetadata(file)).rejects.toThrow(
      "Il formato dell'immagine non corrisponde al MIME dichiarato",
    );
  });

  test("rejects a PNG signature without an image header", async () => {
    const signature = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
    const file = new File([signature], "truncated.png", { type: "image/png" });

     expect(readProductImageMetadata(file)).rejects.toBeInstanceOf(BadRequestError);
  });
});
