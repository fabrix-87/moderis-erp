/*
  Warnings:

  - A unique constraint covering the columns `[tenant_id,code]` on the table `categories` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[tenant_id,code]` on the table `manufacturers` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `code` to the `categories` table without a default value. This is not possible if the table is not empty.
  - Added the required column `code` to the `manufacturers` table without a default value. This is not possible if the table is not empty.

*/
BEGIN;

-- CreateEnum
CREATE TYPE "EntitySequenceType" AS ENUM ('CUSTOMER', 'SUPPLIER', 'LEAD', 'MANUFACTURER');

-- AlterTable
ALTER TABLE "categories" ADD COLUMN     "code" VARCHAR(50) NOT NULL;

-- Add the manufacturer code as nullable to support existing records.
ALTER TABLE "manufacturers"
ADD COLUMN "code" VARCHAR(20);

-- Generate sequential manufacturer codes independently for each tenant.
WITH numbered_manufacturers AS (
    SELECT
        "id",
        ROW_NUMBER() OVER (
            PARTITION BY "tenant_id"
            ORDER BY "created_at", "id"
        ) AS row_num
    FROM "manufacturers"
)
UPDATE "manufacturers" AS m
SET "code" = 'MFR-' || LPAD(
    n.row_num::TEXT,
    GREATEST(4, LENGTH(n.row_num::TEXT)),
    '0'
)
FROM numbered_manufacturers AS n
WHERE m."id" = n."id";

-- Enforce the required manufacturer code after backfilling.
ALTER TABLE "manufacturers"
ALTER COLUMN "code" SET NOT NULL;

-- CreateTable
CREATE TABLE "entity_sequences" (
    "tenant_id" TEXT NOT NULL,
    "entity_type" "EntitySequenceType" NOT NULL,
    "prefix" VARCHAR(8) NOT NULL,
    "padding" INTEGER NOT NULL DEFAULT 4,
    "last_value" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "entity_sequences_pkey"
        PRIMARY KEY ("tenant_id", "entity_type"),

    -- Restrict prefixes to uppercase alphanumeric characters.
    CONSTRAINT "entity_sequences_prefix_check"
        CHECK ("prefix" ~ '^[A-Z0-9]{1,8}$'),

    -- Ensure numeric padding stays within the supported range.
    CONSTRAINT "entity_sequences_padding_check"
        CHECK ("padding" BETWEEN 1 AND 10),

    -- Prevent negative sequence values.
    CONSTRAINT "entity_sequences_last_value_check"
        CHECK ("last_value" >= 0)
);

-- CreateIndex
CREATE UNIQUE INDEX "entity_sequences_tenant_id_prefix_key" ON "entity_sequences"("tenant_id", "prefix");

-- CreateIndex
CREATE UNIQUE INDEX "categories_tenant_id_code_key" ON "categories"("tenant_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "manufacturers_tenant_id_code_key" ON "manufacturers"("tenant_id", "code");

-- AddForeignKey
ALTER TABLE "entity_sequences" ADD CONSTRAINT "entity_sequences_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================================
-- INITIALIZE ENTITY SEQUENCES FOR EXISTING TENANTS
-- ============================================================================

-- Preserve the historical lead sequence value when available.
DO $$
DECLARE
    historical_lead_value BIGINT;
BEGIN
    IF to_regclass('lead_code_seq') IS NOT NULL THEN
        SELECT
            CASE
                WHEN is_called THEN last_value
                ELSE 0
            END
        INTO historical_lead_value
        FROM lead_code_seq;

        UPDATE "entity_sequences"
        SET
            "last_value" = GREATEST(
                "last_value",
                historical_lead_value
            )::INTEGER,
            "updated_at" = CURRENT_TIMESTAMP
        WHERE "entity_type" = 'LEAD'
          AND "last_value" < historical_lead_value;
    END IF;
END $$;

WITH sequence_defaults ("entity_type", "prefix") AS (
    VALUES
        ('CUSTOMER'::"EntitySequenceType", 'CLI'),
        ('SUPPLIER'::"EntitySequenceType", 'SUP'),
        ('LEAD'::"EntitySequenceType", 'LEAD'),
        ('MANUFACTURER'::"EntitySequenceType", 'MFR')
),

-- Extract the highest existing numeric suffix for each tenant and entity.
existing_sequences AS (

    -- Customers
    SELECT
        "tenant_id",
        'CUSTOMER'::"EntitySequenceType" AS "entity_type",
        MAX(SPLIT_PART("code", '-', 2)::BIGINT) AS "last_value"
    FROM "companies"
    WHERE "code" ~ '^CLI-[0-9]+$'
    GROUP BY "tenant_id"

    UNION ALL

    -- Suppliers
    SELECT
        "tenant_id",
        'SUPPLIER'::"EntitySequenceType" AS "entity_type",
        MAX(SPLIT_PART("code", '-', 2)::BIGINT) AS "last_value"
    FROM "companies"
    WHERE "code" ~ '^SUP-[0-9]+$'
    GROUP BY "tenant_id"

    UNION ALL

    -- Leads, including soft-deleted records.
    SELECT
        "tenant_id",
        'LEAD'::"EntitySequenceType" AS "entity_type",
        MAX(SPLIT_PART("code", '-', 2)::BIGINT) AS "last_value"
    FROM "leads"
    WHERE "code" ~ '^LEAD-[0-9]+$'
    GROUP BY "tenant_id"

    UNION ALL

    -- Manufacturers, using the codes generated during this migration.
    SELECT
        "tenant_id",
        'MANUFACTURER'::"EntitySequenceType" AS "entity_type",
        MAX(SPLIT_PART("code", '-', 2)::BIGINT) AS "last_value"
    FROM "manufacturers"
    WHERE "code" ~ '^MFR-[0-9]+$'
    GROUP BY "tenant_id"
)

INSERT INTO "entity_sequences" (
    "tenant_id",
    "entity_type",
    "prefix",
    "padding",
    "last_value",
    "created_at",
    "updated_at"
)
SELECT
    t."id",
    d."entity_type",
    d."prefix",
    4,
    COALESCE(e."last_value", 0)::INTEGER,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "tenants" AS t
CROSS JOIN sequence_defaults AS d
LEFT JOIN existing_sequences AS e
    ON e."tenant_id" = t."id"
    AND e."entity_type" = d."entity_type";

COMMIT;