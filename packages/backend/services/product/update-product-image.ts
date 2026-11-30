import { prisma } from "@/config/prisma-config";
import type { UpdateProductImageInput } from "@mini-erp/shared";
import { updateProductImagePosition } from "./update-product-image-position";
import { withTenantScope } from "@/helpers/prisma-helper";
import { runSerializableTransaction } from "@/utils/serializable-transaction-utils";

/** Reorders a product image and returns its updated catalog representation. */
export async function updateProductImage(
  tenantId: string,
  productId: string,
  imageId: string,
  input: UpdateProductImageInput,
) {
  return runSerializableTransaction(prisma, async (tx) => {
    await updateProductImagePosition(tx, imageId, tenantId, productId, input.position);

    return tx.productImage.findUniqueOrThrow({
      where: {
        id: imageId,
        tenantId,
        productId,
        product: withTenantScope(tenantId, { id: productId }),
      },
      select: {
        id: true,
        productId: true,
        variantId: true,
        imageUrl: true,
        position: true,
        isCover: true,
      },
    });
  });
}
