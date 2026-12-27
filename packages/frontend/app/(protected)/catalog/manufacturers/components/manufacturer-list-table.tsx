import { DataPagination } from "@/components/data-pagination";
import DeleteDialog from "@/components/dialog/delete-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateIT } from "@/helpers/date-helper";
import type {
  EntityPermissions,
  Manufacturer,
  PaginationInfo,
  UpdateManufacturerFormValues,
} from "@mini-erp/shared";
import { MoreHorizontal, Pencil, Power, PowerOff, Tag, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { ManufacturerFormSheet } from "./manufacturer-form-sheet";
import {
  deleteManufacturerAction,
  toggleManufacturerActiveAction,
} from "@/actions/manufacturer-actions";

interface ManufacturerListPageProps {
  manufacturers: Manufacturer[];
  pagination: PaginationInfo;
  isLoading: boolean;
  permissions: EntityPermissions;
  updateSubmit: (data: UpdateManufacturerFormValues, manufacturerId: string) => Promise<boolean>;
}

export function ManufacturerListTable({
  manufacturers,
  pagination,
  isLoading,
  permissions,
  updateSubmit,
}: ManufacturerListPageProps): React.ReactElement {
  const t = useTranslations("catalog.manufacturers");
  const tc = useTranslations("common");

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedManufacturer, setSelectedManufacturer] = useState<Manufacturer | null>(null);

  const handleDelete = async (): Promise<void> => {
    if (!deleteId) return;
    setIsDeleting(true);
    const result = await deleteManufacturerAction(deleteId);
    setIsDeleting(false);
    setDeleteId(null);
    if (result.success) {
      toast.success(t("deleteSuccess"));
    } else {
      toast.error(result.error ?? t("deleteError"));
    }
  };

  const handleToggleActive = async (id: string): Promise<void> => {
    const result = await toggleManufacturerActiveAction(id);
    if (result.success) {
      toast.success(t("toggleActiveSuccess"));
    } else {
      toast.error(t("toggleActiveError"));
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10" />
              <TableHead>{t("tableFields.code")}</TableHead>
              <TableHead>{t("tableFields.name")}</TableHead>
              <TableHead>{t("tableFields.active")}</TableHead>
              <TableHead>{t("tableFields.createdAt")}</TableHead>
              <TableHead>{t("tableFields.updatedAt")}</TableHead>
              <TableHead>{t("form.customFields.title")}</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                  {tc("feedback.loading")}
                </TableCell>
              </TableRow>
            ) : manufacturers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                  {t("noResults")}
                </TableCell>
              </TableRow>
            ) : (
              manufacturers.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>
                    <Tag className="h-5 w-5 text-primary" />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">{m.code}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">{m.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {m.active ? (
                        <Badge variant="default">{tc("status.active")}</Badge>
                      ) : (
                        <Badge variant="destructive">{tc("status.inactive")}</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{formatDateIT(m.createdAt)}</TableCell>
                  <TableCell>{formatDateIT(m.updatedAt)}</TableCell>
                  <TableCell>
                    {m.customFields?.map((field, index) => (
                      <Badge
                        key={index}
                        variant="outline"
                        className="mr-1"
                      >{`${field.field}: ${field.value}`}</Badge>
                    ))}
                  </TableCell>
                  {/* Row actions */}
                  <TableCell>
                    {(permissions.canUpdate || permissions.canDelete) && (
                      <>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0"
                              aria-label={tc("actions.label")}
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {permissions.canUpdate && (
                              <>
                                <DropdownMenuItem onClick={() => handleToggleActive(m.id)}>
                                  {m.active ? (
                                    <>
                                      <PowerOff className="mr-2 h-4 w-4" aria-hidden="true" />
                                      {tc("actions.disable")}
                                    </>
                                  ) : (
                                    <>
                                      <Power className="mr-2 h-4 w-4" aria-hidden="true" />
                                      {tc("actions.enable")}
                                    </>
                                  )}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setSelectedManufacturer(m)}>
                                  <Pencil className="mr-2 h-4 w-4" /> {tc("actions.edit")}
                                </DropdownMenuItem>
                              </>
                            )}
                            {permissions.canDelete && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant="destructive"
                                  onClick={() => setDeleteId(m.id)}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" /> {tc("actions.delete")}
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </>
                    )}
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

      {selectedManufacturer && (
        <ManufacturerFormSheet
          mode={"edit"}
          open={!!selectedManufacturer}
          onOpenChange={(open) => !open && setSelectedManufacturer(null)}
          manufacturer={selectedManufacturer}
          updateSubmit={updateSubmit}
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
