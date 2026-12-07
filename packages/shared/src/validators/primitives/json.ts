import { z } from "zod";
import { jsonValueSchema } from "../base";

/** Inferred JSON type, usable in `types/` and in the backend. */
export type JsonValue = z.infer<typeof jsonValueSchema>;
