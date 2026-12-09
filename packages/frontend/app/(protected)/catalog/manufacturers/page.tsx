import { PageHeader } from "@/components/page-header";
import { checkEntityPermissions, requirePermission } from "@/lib/server/auth";
import { getAllManufacturers } from "@/services/server/manufacturer-service";
import { SearchParamsProps } from "@/types/page-types";
import { ManufacturerQueryInput, manufacturerQuerySchema } from "@mini-erp/shared";
import { getTranslations } from "next-intl/server";
import { ManufacturersListPage } from "./components/manufacturer-list-page";

export default async function ManufacturersPage({
  searchParams,
}: SearchParamsProps<ManufacturerQueryInput>) {
  await requirePermission("product:read");

  const params = await searchParams;
  const queryParams: ManufacturerQueryInput = manufacturerQuerySchema.parse(params);

  const [result, permissions] = await Promise.all([
    getAllManufacturers(queryParams, 30),
    checkEntityPermissions("product"),
  ]);

  const t = await getTranslations("catalog.manufacturer");

  return (
    <>
      <PageHeader title={t("title")} subtitle={t("description")} />
      <ManufacturersListPage
        manufacturers={result.data}
        pagination={result.pagination}
        searchParams={queryParams}
        permissions={permissions}
      />
    </>
  );
}
