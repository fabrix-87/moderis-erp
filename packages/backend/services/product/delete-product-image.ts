import { createMinioS3Client, getMinioConfig } from "@/config/minio-config";
import { prisma } from "@/config/prisma-config";
import { Prisma } from "@/generated/prisma/client";
import { withTenantScope } from "@/helpers/prisma-helper";
import { NotFoundError } from "@/utils/app-error-utils";

/** Deletes the image record and attempts to remove its original object. */
export async function deleteProductImage(
  tenantId: string,
  productId: string,
  imageId: string,
): Promise<void> {
  const client = createMinioS3Client(getMinioConfig());

  const image = await prisma.productImage
    .delete({
      where: {
        id: imageId,
        tenantId,
        productId,
        product: withTenantScope(tenantId, { id: productId }),
      },
      select: { storageKey: true },
    })
    .catch((error: unknown) => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        throw new NotFoundError("Immagine non trovata");
      }

      throw error;
    });

  try {
    await client.delete(image.storageKey);
  } catch (error) {
    console.error("Product image object deletion failed", {
      tenantId,
      productId,
      imageId,
      storageKey: image.storageKey,
      error,
    });
  }
}
