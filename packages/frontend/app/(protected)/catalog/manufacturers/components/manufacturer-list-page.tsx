"use client";

import type {
  CreateManufacturerFormValues,
  EntityPermissions,
  Manufacturer,
  ManufacturerQueryInput,
  PaginationInfo,
} from "@mini-erp/shared";
import { useTranslations } from "next-intl";

import { useState } from "react";
import { ManufacturerListTable } from "./manufacturer-list-table";
import { createManufacturerAction, updateManufacturerAction } from "@/actions/manufacturer-actions";
import { toast } from "sonner";
import { ActionToolbar } from "@/components/action-toolbar";
import { ManufacturerFormSheet } from "./manufacturer-form-sheet";
import { ManufacturerFilters } from "./manufacturer-filters";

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
  const t = useTranslations("catalog.manufacturers");

  const createSubmit = async (data: CreateManufacturerFormValues) => {
    const result = await createManufacturerAction(data);
    if (result.success && result.data) {
      toast.success(t("createSuccess"));
    } else {
      toast.error(result.error ?? t("createError"));
    }
  };

  const updateSubmit = async (data: CreateManufacturerFormValues, id: string) => {
    const result = await updateManufacturerAction(data, id);
    if (result.success && result.data) {
      toast.success(t("updateSuccess"));
    } else {
      toast.error(result.error ?? t("updateError"));
    }
  };

  return (
    <>
      <ManufacturerFilters searchParams={searchParams} onPendingChange={setLoading} />
      <ActionToolbar
        ariaLabelKey="catalog.manufacturers.toolbar.ariaLabel"
        buttons={[
          {
            type: "sheet",
            mode: "custom",
            key: "new-manufacturer",
            labelKey: "catalog.manufacturers.createNewButton",
            renderSheet: ({ open, onOpenChange }) => (
              <ManufacturerFormSheet
                onOpenChange={onOpenChange}
                open={open}
                createSubmit={createSubmit}
              />
            ),
          },
        ]}
      />
      <ManufacturerListTable
        manufacturers={manufacturers}
        pagination={pagination}
        isLoading={isLoading}
        permissions={permissions}
        updateSubmit={updateSubmit}
      />
    </>
  );
}
