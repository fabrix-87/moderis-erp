"use client";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  type Manufacturer,
  type CreateManufacturerFormValues,
  type UpdateManufacturerFormValues,
  createManufacturerSchema,
  updateManufacturerSchema,
} from "@mini-erp/shared";
import { Plus, Save, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";

type ManufacturerSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
} & (
  | {
      mode: "create";
      manufacturer?: never;
      createSubmit: (data: CreateManufacturerFormValues) => Promise<boolean>;
      updateSubmit?: never;
    }
  | {
      mode: "edit";
      manufacturer: Manufacturer;
      createSubmit?: never;
      updateSubmit: (
        data: UpdateManufacturerFormValues,
        manufacturerId: string,
      ) => Promise<boolean>;
    }
);

export function ManufacturerFormSheet({
  manufacturer,
  open,
  onOpenChange,
  createSubmit,
  updateSubmit,
}: ManufacturerSheetProps) {
  const t = useTranslations("catalog.manufacturers");
  const tf = useTranslations("form");
  const mode = manufacturer ? "edit" : "create";
  const schema = mode === "create" ? createManufacturerSchema : updateManufacturerSchema;
  const [submitSuccess, setSubmitSuccess] = useState(false);

  if (!createSubmit && !updateSubmit) return <>Handle not found</>;

  // I valori correnti derivati dalle prop
  const formValues = useMemo(
    (): CreateManufacturerFormValues => ({
      name: manufacturer?.name || "",
      customFields: manufacturer?.customFields || [],
    }),
    [manufacturer],
  );

  const form = useForm<CreateManufacturerFormValues | UpdateManufacturerFormValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    values: formValues,
  });

  // Resetta il form con i valori aggiornati quando il Sheet si apre
  useEffect(() => {
    if (open) {
      form.reset(formValues);
    }
  }, [open, formValues, form]);

  const isPending = form.formState.isSubmitting;

  const handleFormSubmit = async (
    data: CreateManufacturerFormValues | UpdateManufacturerFormValues,
  ) => {
    if (mode === "edit" && manufacturer?.id && updateSubmit) {
      setSubmitSuccess(await updateSubmit(data as CreateManufacturerFormValues, manufacturer.id));
    } else if (createSubmit) {
      setSubmitSuccess(await createSubmit(data as CreateManufacturerFormValues));
    }
    onOpenChange(!submitSuccess);
  };

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) form.reset();
    onOpenChange(nextOpen);
  }

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "customFields",
  });

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent className="flex h-dvh w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
        <SheetHeader className="shrink-0 border-b px-6 py-5 pr-12 text-left">
          <SheetTitle className="text-lg font-semibold tracking-tight">
            {mode === "create"
              ? t("newManufacturer")
              : t("editManufacturer", { name: manufacturer?.name || "" })}
          </SheetTitle>
          <SheetDescription className="text-sm leading-relaxed">
            {mode === "create" ? t("newManufacturerDescription") : t("editManufacturerDescription")}
          </SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleFormSubmit)}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {t("tableFields.name")}{" "}
                        <span className="text-destructive" aria-hidden="true">
                          *
                        </span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          title={t("form.placeholders.name")}
                          placeholder={t("form.placeholders.name")}
                          autoComplete="off"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <section className="space-y-3" aria-labelledby="manufacturer-logo-title">
                  <div className="space-y-1">
                    <h3 id="manufacturer-logo-title" className="text-sm font-semibold">
                      {t("form.logo.title")}
                    </h3>
                    <p className="text-xs text-muted-foreground">{t("form.logo.description")}</p>
                  </div>

                  <div className="rounded-lg border border-dashed p-4">
                    <label htmlFor="manufacturer-logo" className="text-sm font-medium">
                      {t("form.logo.label")}
                    </label>
                    <Input
                      id="manufacturer-logo"
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      disabled
                      className="mt-2 cursor-not-allowed"
                      aria-describedby="manufacturer-logo-help"
                    />
                    <p id="manufacturer-logo-help" className="mt-2 text-xs text-muted-foreground">
                      {t("form.logo.notAvailable")}
                    </p>
                  </div>
                </section>

                <section className="space-y-3" aria-labelledby="manufacturer-custom-fields-title">
                  <div className="flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h3 id="manufacturer-custom-fields-title" className="text-sm font-semibold">
                        {t("form.customFields.title")}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {t("form.customFields.description")}
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => append({ field: "", value: "" })}
                    >
                      <Plus className="mr-2 size-4" aria-hidden="true" />
                      {t("form.customFields.add")}
                    </Button>
                  </div>

                  {fields.length > 0 ? (
                    <div className="space-y-3">
                      {fields.map((item, index) => (
                        <div key={item.id} className="space-y-3 rounded-lg border bg-card p-4">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-sm font-medium">
                              {t("form.customFields.item", { index: index + 1 })}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-8 text-muted-foreground hover:text-destructive"
                              onClick={() => remove(index)}
                              aria-label={t("form.customFields.remove", { index: index + 1 })}
                            >
                              <Trash2 className="size-4" aria-hidden="true" />
                            </Button>
                          </div>

                          <div className="space-y-3">
                            <FormField
                              control={form.control}
                              name={`customFields.${index}.field` as const}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>{t("form.customFields.field")}</FormLabel>
                                  <FormControl>
                                    <Input
                                      {...field}
                                      value={field.value ?? ""}
                                      placeholder={t("form.customFields.fieldPlaceholder")}
                                      autoComplete="off"
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={form.control}
                              name={`customFields.${index}.value` as const}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>{t("form.customFields.value")}</FormLabel>
                                  <FormControl>
                                    <Input
                                      {...field}
                                      value={field.value ?? ""}
                                      placeholder={t("form.customFields.valuePlaceholder")}
                                      autoComplete="off"
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                      {t("form.customFields.empty")}
                    </div>
                  )}
                </section>
              </div>
            </div>
            <div className="flex shrink-0 justify-end gap-2 border-t bg-background px-6 py-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isPending}
              >
                {tf("cancel")}
              </Button>

              <Button type="submit" disabled={isPending} aria-busy={isPending}>
                <Save className="size-4" aria-hidden="true" />
                {isPending ? tf("saving") : tf("submit")}
              </Button>
            </div>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
