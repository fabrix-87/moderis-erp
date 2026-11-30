import type { Prisma } from "../../generated/prisma/client";
import { withTenantScope } from "../../helpers/prisma-helper";
import { BadRequestError, NotFoundError } from "../../utils/app-error-utils";

/**
 * Moves an image to a zero-based index in the product gallery.
 * Persists contiguous positions using the caller's transaction.
 */
export async function updateProductImagePosition(
  tx: Prisma.TransactionClient,
  imageId: string,
  tenantId: string,
  productId: string,
  newPosition: number,
): Promise<void> {
  const scope = {
    tenantId,
    productId,
    product: withTenantScope(tenantId, { id: productId }),
  } satisfies Prisma.ProductImageWhereInput;

  const images = await tx.productImage.findMany({
    where: scope,
    select: { id: true, position: true },
    orderBy: [{ position: "asc" }, { id: "asc" }],
  });

  const oldIndex = images.findIndex((image) => image.id === imageId);
  const target = images[oldIndex];

  if (!target) {
    throw new NotFoundError("Immagine non trovata");
  }

  if (!Number.isInteger(newPosition) || newPosition < 0 || newPosition >= images.length) {
    throw new BadRequestError("Posizione immagine fuori intervallo");
  }

  if (oldIndex === newPosition) return;

  images.splice(oldIndex, 1);
  images.splice(newPosition, 0, target);

  for (const [position, image] of images.entries()) {
    if (image.position === position) continue;

    await tx.productImage.update({
      where: { ...scope, id: image.id },
      data: { position },
    });
  }
}
