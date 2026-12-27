"use client";

import type {
  CreateManufacturerFormValues,
  EntityPermissions,
  Manufacturer,
  ManufacturerQueryInput,
  PaginationInfo,
  UpdateManufacturerFormValues,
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

  const createSubmit = async (data: CreateManufacturerFormValues): Promise<boolean> => {
    const result = await createManufacturerAction(data);

    if (!result.success || !result.data) {
      toast.error(result.error ?? t("createError"));
      return false;
    }

    toast.success(t("createSuccess"));
    return true;
  };

  const updateSubmit = async (data: UpdateManufacturerFormValues, id: string): Promise<boolean> => {
    const result = await updateManufacturerAction(data, id);

    if (!result.success || !result.data) {
      toast.error(result.error ?? t("updateError"));
      return false;
    }

    toast.success(t("updateSuccess"));
    return true;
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
            hidden: !permissions.canCreate,
            renderSheet: ({ open, onOpenChange }) => (
              <ManufacturerFormSheet
                mode={"create"}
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
