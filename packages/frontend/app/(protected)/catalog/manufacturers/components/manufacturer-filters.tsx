import { FilterBar, FilterInitialValues } from "@/components/filter-bar";
import { getRoute } from "@/lib/navigation-routes";
import type { FilterFieldConfig } from "@/types/filter-types";
import type { ManufacturerQueryInput } from "@mini-erp/shared";
import { useTranslations } from "next-intl";
import { useMemo } from "react";

interface ManufacturerFiltersProps {
  searchParams: ManufacturerQueryInput;
  onPendingChange: (pending: boolean) => void;
}

const DEFAULT_VALUES = {
  search: "",
  active: "ALL",
};

export function ManufacturerFilters({ searchParams, onPendingChange }: ManufacturerFiltersProps) {
  const t = useTranslations("catalog.manufacturers");
  const tf = useTranslations("form.filters");
  const basePath = useMemo(() => getRoute("manufacturers"), [getRoute]);

  const FILTER_FIELDS = useMemo<FilterFieldConfig[]>(
    () => [
      {
        type: "search",
        key: "search",
        placeholder: t("filters.searchPlaceholder"),
        debounceMs: 500,
        colSpan: 2,
      },
      {
        type: "select",
        key: "active",
        options: [
          {
            label: tf("active.ALL"),
            value: "ALL",
            default: true,
          },
          {
            label: tf("active.enabled"),
            value: "true",
          },
          {
            label: tf("active.disabled"),
            value: "false",
          },
        ],
      },
    ],
    [t, basePath],
  );

  const initialValues: FilterInitialValues = {
    search: searchParams.search ?? DEFAULT_VALUES.search,
    active: searchParams.active ? String(searchParams.active) : DEFAULT_VALUES.active,
  };

  return (
    <FilterBar
      basePath={basePath}
      defaultValues={DEFAULT_VALUES}
      fields={FILTER_FIELDS}
      initialValues={initialValues}
      onPendingChange={onPendingChange}
    />
  );
}
