import { DataPagination } from "@/components/data-pagination";
import DeleteDialog from "@/components/dialog/delete-dialog";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateIT } from "@/helpers/date-helper";
import type { EntityPermissions, Manufacturer, PaginationInfo } from "@mini-erp/shared";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

interface ManufacturerListPageProps {
  manufacturers: Manufacturer[];
  pagination: PaginationInfo;
  isLoading: boolean;
  permissions: EntityPermissions;
}

export function ManufacturerListTable({
  manufacturers,
  pagination,
  isLoading,
  permissions,
}: ManufacturerListPageProps): React.ReactElement {
  const t = useTranslations("catalog.manufacturer");
  const tc = useTranslations("common");

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedManufacturer, setSelectedManufacturer] = useState<Manufacturer | null>(null);

  const handleDelete = async (): Promise<void> => {
    if (!deleteId) return;
    setIsDeleting(true);
    //const result = await deleteWarehouseAction(deleteId);
    const result = { success: true, error: null }; // momentaneo
    setIsDeleting(false);
    setDeleteId(null);
    if (result.success) {
      toast.success(t("deleteSuccess"));
    } else {
      toast.error(result.error ?? t("deleteError"));
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead />
              <TableHead>{t("tableFields.name")}</TableHead>
              <TableHead>{t("tableFields.active")}</TableHead>
              <TableHead>{t("tableFields.createdAt")}</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {manufacturers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                  {t("noResults")}
                </TableCell>
              </TableRow>
            ) : (
              manufacturers.map((m) => (
                <TableRow
                  key={m.id}
                >
                  <TableCell>{ }</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">{m.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {m.active ? (
                        <Badge variant="outline">{tc("status.active")}</Badge>
                      ) : (
                        <Badge variant="destructive">{t("status.inactive")}</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{formatDateIT(m.createdAt)}</TableCell>
                  {/* Row actions */}
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    Actions
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      {pagination && (
        <DataPagination
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          limit={pagination.itemsPerPage}
          hasNextPage={pagination.hasNextPage}
          hasPrevPage={pagination.hasPrevPage}
          itemLabel={t("itemLabel")}
        />
      )}

      <DeleteDialog
        isOpen={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title={t("deleteDialog.title")}
        handleDelete={handleDelete}
        isDeleting={isDeleting}
      >
        {t("deleteDialog.description")}
      </DeleteDialog>
    </div>
  );
}
