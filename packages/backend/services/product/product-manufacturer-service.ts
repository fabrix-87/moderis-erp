import { prisma } from "@/config/prisma-config";
import { Prisma } from "@/generated/prisma/client";
import { generateEntityCode } from "@/helpers/entity-sequence-helper";
import { toJsonField } from "@/helpers/prisma-helper";
import { ConflictError, NotFoundError } from "@/utils/app-error-utils";
import { runSerializableTransaction } from "@/utils/serializable-transaction-utils";
import type {
  CreateManufacturerInput,
  Manufacturer,
  ManufacturerQueryInput,
  UpdateManufacturerInput,
} from "@mini-erp/shared";

import { manufacturerCustomFieldsSchema } from "@mini-erp/shared";

/**
 * Retrieves the tenant's manufacturers, optionally filtering by active status
 * and name, in alphabetical order with pagination.
 *
 * @param tenantId - The ID of the tenant that owns the manufacturers.
 * @param query - Search, status, and pagination filters.
 * @returns The matching manufacturers with validated custom fields.
 */
export async function getManufacturers(
  tenantId: string,
  query: ManufacturerQueryInput,
): Promise<Manufacturer[]> {
  const where: Prisma.ManufacturerWhereInput = {
    tenantId,
  };

  const { page = 1, limit = 20 } = query;

  const search = query.search?.trim();

  if (query.active !== undefined) {
    where.active = query.active;
  }
  if (search) where.name = { contains: search, mode: "insensitive" };

  const manufacturers = await prisma.manufacturer.findMany({
    where,
    select: {
      id: true,
      code: true,
      name: true,
      active: true,
      customFields: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { name: "asc" },
    take: limit,
    skip: (page - 1) * limit,
  });

  return manufacturers.map(({ customFields, ...manufacturer }) => ({
    ...manufacturer,
    customFields: manufacturerCustomFieldsSchema.parse(customFields),
  }));
}

/**
 * Retrieves a manufacturer belonging to the specified tenant.
 *
 * @param tenantId - The ID of the tenant that owns the manufacturer.
 * @param manufacturerId - The ID of the manufacturer to retrieve.
 * @returns The manufacturer with validated custom fields.
 * @throws {NotFoundError} If no manufacturer with that ID exists in the tenant.
 */
export async function getManufacturer(
  tenantId: string,
  manufacturerId: string,
): Promise<Manufacturer> {
  const manufacturer = await prisma.manufacturer.findUnique({
    where: { id: manufacturerId, tenantId },
    select: {
      id: true,
      code: true,
      name: true,
      active: true,
      customFields: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!manufacturer) throw new NotFoundError("Manufacturer not found");

  return {
    ...manufacturer,
    customFields: manufacturerCustomFieldsSchema.parse(manufacturer.customFields),
  };
}

/**
 * Creates a manufacturer for the specified tenant.
 *
 * @param data - Validated manufacturer data, including optional custom fields.
 * @param tenantId - The ID of the tenant that owns the manufacturer.
 * @returns The created manufacturer with validated custom fields.
 */
export async function createManufacturer(
  data: CreateManufacturerInput,
  tenantId: string,
): Promise<Manufacturer> {
  const { customFields, ...manufacturerData } = data;
  const manufacturer = await prisma.$transaction(async (tx) => {
    const code = await generateEntityCode(tx, tenantId, "MANUFACTURER");

    return tx.manufacturer.create({
      data: {
        ...manufacturerData,
        code,
        customFields: toJsonField(customFields) ?? Prisma.DbNull,
        tenantId,
      },
      select: {
        id: true,
        code: true,
        name: true,
        active: true,
        customFields: true,
        createdAt: true,
      },
    });
  });

  return {
    ...manufacturer,
    customFields:
      manufacturer.customFields === null
        ? []
        : manufacturerCustomFieldsSchema.parse(manufacturer.customFields),
  };
}

/**
 * Updates a manufacturer belonging to the specified tenant.
 *
 * @param tenantId - The ID of the tenant that owns the manufacturer.
 * @param manufacturerId - The ID of the manufacturer to update.
 * @param data - Validated fields to update.
 * @returns The updated manufacturer with validated custom fields.
 */
export async function updateManufacturer(
  tenantId: string,
  manufacturerId: string,
  data: UpdateManufacturerInput,
): Promise<Manufacturer> {
  const { customFields, ...manufacturerData } = data;
  const manufacturer = await prisma.manufacturer.update({
    where: { id: manufacturerId, tenantId },
    data: {
      ...manufacturerData,
      ...(customFields === undefined ? {} : { customFields: toJsonField(customFields) }),
    },
    select: {
      id: true,
      code: true,
      name: true,
      active: true,
      customFields: true,
      createdAt: true,
    },
  });
  return {
    ...manufacturer,
    customFields:
      manufacturer.customFields === null
        ? []
        : manufacturerCustomFieldsSchema.parse(manufacturer.customFields),
  };
}

/**
 * Toggles the active status of a manufacturer within the specified tenant.
 *
 * @param tenantId - Tenant owning the manufacturer.
 * @param manufacturerId - Manufacturer identifier.
 * @returns The updated manufacturer.
 * @throws NotFoundError If the manufacturer does not exist in the tenant.
 */
export async function toggleManufacturerActive(
  tenantId: string,
  manufacturerId: string,
): Promise<Manufacturer> {
  const manufacturer = await runSerializableTransaction(prisma, async (tx) => {
    const existingManufacturer = await tx.manufacturer.findUnique({
      where: { id: manufacturerId, tenantId },
      select: { active: true },
    });

    if (!existingManufacturer) {
      throw new NotFoundError("Manufacturer not found");
    }

    return tx.manufacturer.update({
      where: { id: manufacturerId, tenantId },
      data: {
        active: !existingManufacturer.active,
      },
      select: {
        id: true,
        code: true,
        name: true,
        active: true,
        customFields: true,
        createdAt: true,
      },
    });
  });

  return {
    ...manufacturer,
    customFields:
      manufacturer.customFields === null
        ? []
        : manufacturerCustomFieldsSchema.parse(manufacturer.customFields),
  };
}

/**
 * Deletes a manufacturer belonging to the specified tenant.
 *
 * @param tenantId - The ID of the tenant that owns the manufacturer.
 * @param manufacturerId - The ID of the manufacturer to delete.
 * @throws {NotFoundError} If the manufacturer does not exist in the tenant.
 * @throws {ConflictError} If products are associated with the manufacturer.
 */
export async function deleteManufacturer(tenantId: string, manufacturerId: string): Promise<void> {
  const manufacturer = await prisma.manufacturer.findUnique({
    where: {
      tenantId_id: {
        tenantId,
        id: manufacturerId,
      },
    },
    select: {
      id: true,
      _count: {
        select: { products: true },
      },
    },
  });

  if (!manufacturer) throw new NotFoundError("Manufacturer not found");

  if (manufacturer._count.products > 0)
    throw new ConflictError(
      `Cannot delete manufacturer: ${manufacturer._count.products} associated products`,
    );

  try {
    await prisma.manufacturer.delete({
      where: {
        tenantId_id: {
          tenantId,
          id: manufacturerId,
        },
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
      throw new ConflictError("Cannot delete manufacturer: associated products");
    }

    throw error;
  }
}
