# `@mini-erp/backend`

Backend package for the mini-erp monorepo. It exposes the Hono HTTP API for
the CRM/ERP domains and contains persistence, authentication, tenant scoping,
document workflows, and operational integrations.

The package currently uses Bun, Hono, PostgreSQL, Prisma 7, Zod 4, Redis, and
MinIO.

## Runtime and dependencies

| Area | Technology |
| --- | --- |
| Runtime | [Bun](https://bun.sh/) |
| HTTP framework | [Hono](https://hono.dev/) |
| Database | PostgreSQL |
| ORM | Prisma 7 |
| Validation | Zod 4 and `@mini-erp/shared` |
| Queue and cache | Redis and BullMQ |
| Object storage | MinIO, through an S3-compatible API |
| Authentication | JWT and bcrypt |
| Logging | Winston with rotating log files |
| Language | TypeScript with strict mode |

Prisma 8 dependencies and configuration are present as preparation for a
future migration. Prisma 8 is not the active ORM workflow. Current schema
operations use Prisma 7 and `prisma/schema`.

## Architecture

The backend uses a layered HTTP architecture:

```text
routes/                 route registration and middleware order
validators/             backend middleware wrappers around shared schemas
controllers/            HTTP handlers and request-level preconditions
services/               reusable business workflows and persistence logic
helpers/                pure or transaction-aware domain helpers
middleware/             authentication, authorization, validation, and errors
utils/                  response, error, and persistence utilities
lib/                    Hono application helpers and bindings
config/                 runtime, database, Redis, storage, and logging config
```

Existing domains use both flat modules (for example,
`controllers/company-controller.ts`) and domain subdirectories (for example,
`controllers/document/`). New code should follow the domain structure where
practical without requiring unrelated repository-wide moves.

The application is created by `create-app.ts` and started by `server.ts`.
Route groups are registered in `routes/index.ts`:

- public routes: authentication and other unauthenticated endpoints;
- protected routes: tenant-aware CRM, sales, finance, warehouse, and document
  endpoints;
- system routes: authenticated system and master-data endpoints.

Protected and system route groups authenticate centrally. An individual public
endpoint may still apply `authenticateToken` locally when authentication is
part of its contract, such as logout.

## Tenant isolation and persistence

Tenant-owned operations must resolve the authorized tenant from the request
context. A tenant ID supplied by a request body is not proof of authorization.
Reads, writes, nested writes, and relation changes must be scoped to the
authorized tenant.

Before writing persistence code:

1. Check the model ID type in `prisma/schema`.
2. Use numeric IDs only for system-scoped integer models.
3. Use the shared CUID validators for tenant-scoped string IDs.
4. Exclude soft-deleted records through the existing soft-delete helpers.
5. Use transactions for dependent multi-table writes.

Prisma schema files are split under `prisma/schema/`. Migrations are stored in
`prisma/migrations/`. Generated Prisma output must not be edited manually.

## Business codes

Each tenant has one `EntitySequence` row per automatically numbered entity
type. The pair `(tenantId, entityType)` identifies the counter. Prefixes must
be unique within a tenant and contain 1–8 uppercase ASCII letters or digits.

| Operation | Counter | First code with default settings |
| --- | --- | --- |
| Create a customer or convert a lead to a customer | `CUSTOMER` | `CLI-0001` |
| Create a supplier | `SUPPLIER` | `SUP-0001` |
| Create a lead | `LEAD` | `LEAD-0001` |
| Create a manufacturer | `MANUFACTURER` | `MFR-0001` |

Lead conversion consumes one customer number and leaves the lead counter
unchanged. Categories use a manually assigned `code` (up to 50 characters),
unique within the tenant and independent of translations and parent category.
Carriers, warehouses and price lists also use manual codes. Document numbering
has its own workflow.

### Allocate a code

Call `generateEntityCode(tx, tenantId, entityType)` from
[`helpers/entity-sequence-helper.ts`](helpers/entity-sequence-helper.ts) inside
the transaction that creates the record. Use the same `tx` for both operations
so a failed insert rolls back the increment. For example, a rejected duplicate
manufacturer name should leave the manufacturer's counter unchanged.

The helper atomically increments `lastValue` and passes the returned prefix,
value and padding to `formatEntityCode()` in `@mini-erp/shared`. Padding sets
the minimum digit count (default 4, allowed range 1–10). After `CLI-9999`
the next code is `CLI-10000`. Changing a prefix must preserve the counter.
Check for collisions with historical company codes before reusing a prefix.

### Initialize and verify counters

When creating a tenant, include the following nested write in
`tx.tenant.create({ data: ... })`, as in [the tenant seed](prisma/seeds/tenant.seed.ts).

```ts
entitySequences: { create: getDefaultEntitySequences() },
```

The seed skips existing tenants. The business code migration initializes
their counters from stored numeric suffixes and assigns codes to existing
manufacturers. A later migration drops the global `lead_code_seq`. Before
switching writers, stop legacy generators and verify that each counter covers
the highest stored suffix for its tenant and prefix.

This query lists missing counters. A complete installation returns no rows.

```sql
SELECT t.id AS tenant_id, e.entity_type
FROM tenants AS t
CROSS JOIN unnest(enum_range(NULL::"EntitySequenceType")) AS e(entity_type)
LEFT JOIN entity_sequences AS s
  ON s.tenant_id = t.id AND s.entity_type = e.entity_type
WHERE s.tenant_id IS NULL;
```

When adding an entity type, update the [Prisma enum](prisma/schema/entity-sequence.prisma)
and the shared defaults, then backfill existing tenants before enabling the
new writer. The generator updates an existing row and fails if it is missing.

## Shared contracts

Request schemas, shared types, constants, and reusable calculation helpers
belong in `@mini-erp/shared`. Backend validator modules should wrap those
schemas with `validateBody`, `validateParams`, `validateQuery`, or `validate`.

Do not duplicate shared request contracts in the backend. Backend-only schemas
are appropriate only for concerns that are genuinely local to the HTTP layer.

## Document workflows

The document domain enforces state transitions and tenant scope in services
and controllers. In particular:

- ordinary edits are limited to editable statuses;
- dedicated approval, rejection, sending, payment, and voiding transitions
  have their own preconditions;
- voiding requires a non-blank reason;
- document conversions use the shared conversion map;
- totals are calculated through shared helpers;
- document numbers are generated transactionally only when required;
- marking a document as sent does not claim that an email was delivered.

## Requirements

- Bun installed and available on `PATH`;
- PostgreSQL available through `DATABASE_URL`;
- Redis available for the configured Redis integration;
- MinIO available when object-storage features are used.

The application requires these environment variables at startup:

```env
DATABASE_URL=postgresql://...
JWT_SECRET=...
JWT_REFRESH_SECRET=...
JWT_ISSUER=...
FRONTEND_URI=http://localhost:3000
```

Copy `.env.example` to `.env` and set values appropriate for the local
environment. JWT secrets should be at least 64 characters in production.

## Development

From `packages/backend`:

```bash
bun install
bun run prisma7:generate
bun run dev
```

The server uses `PORT` when set and defaults to `5000`.

For local MinIO provisioning, run the script from the repository root after
the MinIO service is available:

```bash
sh packages/backend/scripts/provision-minio.sh
```

## Available scripts

| Command | Purpose |
| --- | --- |
| `bun run dev` | Start the development server with watch mode |
| `bun run dev:debug` | Start with the inspector and watch mode |
| `bun run dev:break` | Start with the inspector paused at startup |
| `bun run test` | Run the Bun test suite |
| `bun run prisma7:generate` | Generate the Prisma 7 client from `prisma/` |
| `bun run prisma7:migrate` | Run the Prisma 7 development migration workflow |
| `bun run prisma:docs` | Format the Prisma schema and generate Prisma documentation |
| `bun run build` | Run the package build command defined in `package.json` |
| `bun run start` | Start the compiled server from `dist/server.js` |

Do not apply migrations to shared or production databases as part of routine
verification. Report the exact commands that were run and any checks that
remain unavailable.

## Package structure

```text
packages/backend/
├── config/              runtime and integration configuration
├── controllers/         HTTP controllers, flat and domain-organized
├── docs/                backend architecture and domain documentation
├── helpers/             reusable backend and domain helpers
├── lib/                 Hono application helpers and bindings
├── middleware/          authentication, validation, rate limiting, errors
├── prisma/              Prisma 7 schema, migrations, and seeds
├── routes/              public, protected, system, and domain routes
├── services/            business workflows and persistence orchestration
├── types/               backend-specific types
├── utils/                response, error, and persistence utilities
├── validators/           HTTP validation middleware wrappers
├── create-app.ts         Hono application factory
├── run-server.ts         development import entrypoint
└── server.ts             Bun HTTP server entrypoint
```

## Coding conventions

- Use `kebab-case` filenames, `camelCase` functions, and `PascalCase` types.
- Keep TypeScript strict and avoid introducing new `any` usages; use
  `unknown`, inferred types, or explicit domain types instead.
- Add English JSDoc to public functions and validator exports.
- Read validated input through the typed validated-context helpers.
- Use response helpers and application errors instead of ad hoc error bodies.
- Keep authentication, authorization, tenant scope, validation, and handler
  middleware in the documented order.

## Related packages

- `@mini-erp/shared` — shared contracts, types, constants, and helpers;
- `@mini-erp/frontend` — Next.js frontend consuming the API and shared package.

See the repository root README for monorepo-wide setup and infrastructure
instructions.
