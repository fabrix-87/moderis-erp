import { BadRequestError } from "@/utils/app-error-utils";
import { ProductImageMimeExtension, ProductImageMimeType } from "@mini-erp/shared";

const mimeByFormat = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
} as const;

/** Image metadata detected from the uploaded file header. */
export type ProductImageMetadata = {
  format: ProductImageMimeExtension;
  mimeType: ProductImageMimeType;
  width: number;
  height: number;
};

function isAllowedImageFormat(format: string): format is ProductImageMimeExtension {
  return Object.hasOwn(mimeByFormat, format);
}

/**
 * Reads image metadata and checks that the detected format matches the declared MIME type.
 * This probes the header; it does not decode or sanitize the image.
 */
export async function readProductImageMetadata(file: File): Promise<ProductImageMetadata> {
  const metadata = await new Bun.Image(file).metadata().catch(() => {
    throw new BadRequestError("Impossibile leggere l'intestazione dell'immagine");
  });

  const { format, width, height } = metadata;

  if (!isAllowedImageFormat(format)) {
    throw new BadRequestError("Sono ammesse solo immagini JPEG, PNG e WebP");
  }

  const mimeType = mimeByFormat[format];

  if (file.type !== mimeType) {
    throw new BadRequestError("Il formato dell'immagine non corrisponde al MIME dichiarato");
  }

  return { format, mimeType, width, height };
}
