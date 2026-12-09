"use client";

import type {
  EntityPermissions,
  Manufacturer,
  ManufacturerQueryInput,
  PaginationInfo,
} from "@mini-erp/shared";
import { useTranslations } from "next-intl";

import { useState } from "react";
import { ManufacturerListTable } from "./manufacturer-list-table";

interface ManufacturerListPageProps {
  manufacturers: Manufacturer[];
  pagination: PaginationInfo;
  searchParams: ManufacturerQueryInput;
  permissions: EntityPermissions;
}

export function ManufacturersListPage({
  manufacturers,
  pagination,
  searchParams,
  permissions,
}: ManufacturerListPageProps): React.ReactElement {
  const [isLoading, setLoading] = useState(false);
  const t = useTranslations("catalog.manufacturer");

  return (
    <ManufacturerListTable
      manufacturers={manufacturers}
      pagination={pagination}
      isLoading={isLoading}
      permissions={permissions}
    />
  );
}
