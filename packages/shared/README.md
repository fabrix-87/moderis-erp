# 📦 `@mini-erp/shared`

### The Type-Safe Contract Layer — Shared Validators, Types, Constants & Helpers

> The contract layer of the Moderis ERP monorepo. Shared validators, types, constants and pure
> helpers are consumed by both the Hono backend and the Next.js frontend, reducing duplication
> and contract drift.

***

## 🎯 Why This Package Matters

`@mini-erp/shared` keeps API payloads, frontend forms and domain values aligned. Zod 4 schemas
are the source of truth for request validation; backend middleware uses the same schemas at the
HTTP boundary and the frontend uses them with `standardSchemaResolver`.

The package also centralizes business-code rules. Generated entity codes, manually assigned
codes and product identifiers use explicit shared contracts instead of duplicated regular
expressions or normalization logic in individual consumers.

***

## 🧠 Engineering Highlights

| Aspect | Detail |
|---|---|
| **Schema-first design** | Domain payloads are validated with Zod 4 schemas and inferred TypeScript types |
| **End-to-end type safety** | Public types are derived from schemas where the schema owns the contract (`z.infer<>`) |
| **Reusable primitives** | IDs, dates, decimals, pagination and business-code schemas are shared |
| **Entity sequences** | Constants, types, validators and `formatEntityCode()` support tenant-scoped numbering |
| **Code normalization** | Business codes are trimmed and normalized to uppercase before format validation |
| **Product identifiers** | Product references and variant SKUs additionally support `.` as a separator |
| **Category translations** | Category creation requires a non-empty, language-unique translation set including the default language |
| **ESM build** | TypeScript compiles the package as an ES Module consumed through the workspace alias |
| **Strict conventions** | kebab-case filenames, barrel exports and English JSDoc for public functions |

***

## 🏗️ Package Structure

```text
packages/shared/src/
├── validators/           # Zod schemas for create, update, query and route parameters
│   ├── primitives/       # Reusable field-level schemas, including business-code.ts
│   ├── query/            # Pagination, sorting and query/filter schemas
│   ├── forms/            # Form-specific schema wrappers
│   ├── business/         # Domain-specific validation groups
│   ├── category.ts       # Category codes and category translations
│   ├── entity-sequence.ts# Entity sequence configuration and route parameters
│   ├── product.ts        # Product references, SKUs and product translations
│   └── ...
├── types/                # Domain and input types, mostly inferred from validators
├── constants/            # Enums, limits, patterns and default values
├── helpers/              # Pure helpers, including entity-code formatting and translation fallback
├── services/             # Shared service abstractions
└── index.ts              # Root barrel export
```

The root barrel re-exports validators, types, constants, services, helpers and utilities. The
package also exposes the `validators`, `types`, `constants` and `utils` subpath exports defined
in `package.json`.

***

## 🔢 Entity Sequence Contracts

Automatic business codes are represented by the following shared values:

```typescript
import {
  ENTITY_SEQUENCE_DEFAULTS,
  ENTITY_SEQUENCE_TYPES,
  type EntitySequenceType,
} from "@mini-erp/shared";

const types: readonly EntitySequenceType[] = ENTITY_SEQUENCE_TYPES;
// ["CUSTOMER", "SUPPLIER", "LEAD", "MANUFACTURER"]

ENTITY_SEQUENCE_DEFAULTS.CUSTOMER;
// { prefix: "CLI", padding: 4 }
```

The defaults are:

| Entity type | Default prefix | Default first code |
|---|---:|---:|
| `CUSTOMER` | `CLI` | `CLI-0001` |
| `SUPPLIER` | `SUP` | `SUP-0001` |
| `LEAD` | `LEAD` | `LEAD-0001` |
| `MANUFACTURER` | `MFR` | `MFR-0001` |

`EntitySequenceType` is derived from `ENTITY_SEQUENCE_TYPES`. Sequence configuration supports
prefixes made of 1–8 uppercase ASCII letters or digits, padding from 1 to 10 digits, and a
default padding of 4. Prefixes use `-` as the separator.

The shared helper only formats an already allocated value:

```typescript
import { formatEntityCode } from "@mini-erp/shared";

formatEntityCode("CLI", 42);       // "CLI-0042"
formatEntityCode("SUP", 123, 6);  // "SUP-000123"
formatEntityCode("MFR", 10000);   // "MFR-10000"
```

Allocation and atomic increment remain backend responsibilities. The backend calls
`generateEntityCode()` with the active Prisma transaction; the shared package does not access
Prisma or generate document numbers.

The related schemas are:

- `entitySequenceTypeSchema` — supported sequence entity type;
- `updateEntitySequenceSchema` — strict update payload containing the configurable `prefix`;
- `entitySequenceParamsSchema` — strict route parameters containing `entityType`.

The `EntitySequence` and `UpdateEntitySequenceInput` types are exported from the `types` barrel.

***

## 🏷️ Business Code Contracts

`createBusinessCodeSchema()` is the reusable primitive for manually assigned business codes. It
trims surrounding whitespace, converts letters to uppercase, requires a non-empty value, applies
the caller's maximum length and validates the requested pattern.

```typescript
import { createBusinessCodeSchema, PRODUCT_CODE_PATTERN } from "@mini-erp/shared";

const referenceSchema = createBusinessCodeSchema({
  maxLength: 50,
  pattern: PRODUCT_CODE_PATTERN,
});

referenceSchema.parse("  abc.01  "); // "ABC.01"
```

The standard patterns are:

- `BUSINESS_CODE_PATTERN`: uppercase alphanumeric segments separated by `-` or `_`;
- `PRODUCT_CODE_PATTERN`: the same format, additionally allowing `.` as a segment separator.

The product validator applies `PRODUCT_CODE_PATTERN` to both `Product.reference` and
`ProductVariant.sku`. Category, carrier, warehouse and price-list validators use the standard
business-code schema with their own maximum lengths and required messages. Tenant-scoped
uniqueness is enforced by the backend and database constraints; the shared schema validates
shape and normalization, not persistence uniqueness.

Generated entity codes, manually assigned internal codes and supplier-origin identifiers have
different responsibilities and should not be conflated in frontend types or API payloads.

***

## 🌍 Category Translations

Category translation behavior currently lives in `category.ts` through the category payload
schemas. Shared does not expose a separate create/update schema for an individual
`CategoryTranslation`; `categoryTranslationParamSchema` only validates the `categoryId` and
`languageId` route parameters.

### Creation

`createCategorySchema` requires:

- a non-empty `translations` array;
- one translation per language (`languageId` values must be unique);
- a translation for `DEFAULT_LANGUAGE_ID`, currently `1`;
- `name` trimmed and non-empty for every translation;
- optional slug and SEO metadata fields within their configured limits.

The category `code` is also required and uses the normalized business-code contract.

```typescript
import { createCategorySchema, DEFAULT_LANGUAGE_ID } from "@mini-erp/shared";

createCategorySchema.parse({
  code: "  electronics  ",
  active: true,
  parentId: null,
  translations: [
    { languageId: DEFAULT_LANGUAGE_ID, name: "Elettronica" },
  ],
});
// code is normalized to "ELECTRONICS"
```

### Partial updates

`updateCategorySchema` is derived from the category base schema with `.partial().strict()`. The
`translations` field is therefore optional in an update. When it is supplied, it must still be a
non-empty array with no duplicate language IDs, but the update schema does not require the
default-language translation again. Fields omitted from the payload remain outside the schema's
update input and are handled by the backend update workflow.

The shared helper `resolveTranslation()` can select the requested translation and fall back to
the supplied default language ID:

```typescript
import { resolveTranslation } from "@mini-erp/shared";

const visible = resolveTranslation(category.translations, requestedLanguageId, 1);
```

***

## ✍️ Schema Conventions

Validator modules generally follow this order:

1. enum and constant-backed schemas;
2. reusable base shapes and primitives;
3. strict create schemas, including defaults where applicable;
4. partial, strict update schemas derived from the editable shape;
5. ID and route-parameter schemas;
6. query and special-purpose schemas.

Use shared base ID schemas instead of redefining identifier formats. Keep persistence concerns,
Hono request handling and React state in their owning packages. Do not use asynchronous Zod
refinements in this package; asynchronous checks belong to the authoritative backend workflow.

***

## 🔌 Integration Points

### Backend (Hono)

```typescript
import { createCategorySchema } from "@mini-erp/shared";

app.post("/categories", validateBody(createCategorySchema), createCategoryController);
```

The backend wraps shared schemas with its validation middleware and enforces tenant scope,
authorization and database uniqueness separately.

### Frontend (React Hook Form)

```typescript
import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { createCategorySchema } from "@mini-erp/shared";

const form = useForm({
  resolver: standardSchemaResolver(createCategorySchema),
  mode: "onTouched",
});
```

The frontend should consume the shared contract rather than duplicate business-code patterns or
translation rules locally.

***

## 📐 Domain Coverage

Validators and types cover the main CRM/ERP domains:

| Domain | Modules |
|---|---|
| **CRM** | `lead`, `contact`, `company`, `customer`, `activity`, `opportunity` |
| **Sales** | `document`, `pricelist`, `payment`, `product`, `carrier` |
| **Inventory** | `warehouse`, `category`, `attribute`, `manufacturer`, product variants |
| **Finance** | `tax`, `currency`, `intrastat` |
| **Identity** | `user`, `role`, `tenant`, `auth`, `user-membership`, `user-setting`, `entity-sequence` |
| **Infrastructure** | `address`, `country`, `language`, `audit`, `dashboard` |

***

## 🚀 Local Development

This package is consumed as a Bun workspace dependency; it is not published separately for local
development.

```bash
# From monorepo root
bun install

# Watch mode
cd packages/shared && bun run dev

# Type check
bun run type-check

# Production build
bun run build
```

The build emits ESM JavaScript, declaration files and source maps under `dist/`. Consumers use
the workspace alias `@mini-erp/shared` and its configured subpath exports.

***

## 🔗 See Also

- [Moderis ERP — Root README](../../README.md)
- [`@mini-erp/backend`](../backend/README.md)
- [`@mini-erp/frontend`](../frontend/README.md)

***

*Part of the [Moderis ERP](https://github.com/fabrix-87/mini-erp) monorepo — released under
[AGPLv3](../../LICENSE).*
