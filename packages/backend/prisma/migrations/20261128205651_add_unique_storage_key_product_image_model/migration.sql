/*
  Warnings:

  - A unique constraint covering the columns `[storage_key]` on the table `product_images` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "product_images_storage_key_key" ON "product_images"("storage_key");
