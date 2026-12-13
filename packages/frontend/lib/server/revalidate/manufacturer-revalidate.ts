import { MANUFACTURER_TAGS } from "@/types/manufacturer-types";
import { revalidateEntity, revalidateEntityWithList } from ".";

export const manufacturerRevalidation = {
  manufacturer: (id: string) =>
    revalidateEntityWithList("manufacturers", id, {
      detailTag: MANUFACTURER_TAGS.detail(id),
      listTag: MANUFACTURER_TAGS.list,
    }),

  list: () =>
    revalidateEntity("manufacturers", undefined, {
      listTag: MANUFACTURER_TAGS.list,
    }),
};
