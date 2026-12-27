import { PageHeader } from "@/components/page-header";
import { checkEntityPermissions, requirePermission } from "@/lib/server/auth";
import type { SearchParamsProps } from "@/types/page-types";
import { ManufacturerQueryInput, manufacturerQuerySchema } from "@mini-erp/shared";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";

export default async function CategoriesPage({
  searchParams,
}: SearchParamsProps<ManufacturerQueryInput>) {
  await requirePermission("product:read");

  const params = await searchParams;
  const queryParams: ManufacturerQueryInput = manufacturerQuerySchema.parse(params);

  const t = await getTranslations("catalog.categories");

  return (
    <>
      <PageHeader title={t("title")} subtitle={t("description")} />

    </>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("catalog.categories");

  return {
    title: `${t("title")} | ${process.env.APP_NAME}`,
    description: t("description"),
  };
}