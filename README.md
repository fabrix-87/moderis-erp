# Moderis ERP

Monorepo Bun per un ERP/CRM multi-tenant, composto da API Hono, frontend Next.js e contratti condivisi TypeScript/Zod.

> Il progetto è in sviluppo e non è ancora pronto per l'uso in produzione.

## Struttura

```text
packages/
├── shared/        # Contratti Zod, tipi, costanti e helper condivisi
├── backend/       # API Hono, Prisma 7, PostgreSQL, Redis e MinIO
└── frontend/      # Next.js 16, React 19, TanStack Query e next-intl
```

Il package `@mini-erp/shared` è il livello comune tra backend e frontend: gli schemi Zod e i tipi condivisi riducono la duplicazione dei contratti HTTP e il rischio di disallineamento.

## Stack tecnico

### Backend

- Bun e TypeScript strict
- Hono
- PostgreSQL 15 in Docker Compose
- Prisma 7 con schema multi-file in `packages/backend/prisma/schema/`
- Zod 4 tramite `@mini-erp/shared`
- JWT, bcrypt e gestione delle sessioni
- Redis e BullMQ
- MinIO tramite API compatibile S3
- WebSocket nativi Bun

### Frontend

- Next.js 16 App Router e React 19
- Tailwind CSS 4, shadcn/ui e Radix UI
- TanStack Query e TanStack Table
- React Hook Form con `standardSchemaResolver`
- `next-intl` 4 con locale senza prefisso nell'URL
- Server Actions per le nuove mutation, con servizi client legacy ancora presenti durante la migrazione
- Axios, Sonner, Recharts e `@dnd-kit`

### Infrastruttura locale

`docker-compose.yml` definisce PostgreSQL, Redis, MinIO, backend e frontend. Le porte principali sono:

| Servizio | URL/porta |
| --- | --- |
| Frontend | <http://localhost:3000> |
| Backend API | <http://localhost:5000> |
| PostgreSQL | `localhost:5432` |
| Redis | `localhost:6379` |
| MinIO API | <http://localhost:9000> |
| MinIO Console | <http://localhost:9001> |

## Prerequisiti

- [Bun](https://bun.sh/) installato e disponibile nel `PATH`
- [Docker](https://www.docker.com/) e Docker Compose
- PostgreSQL, Redis e MinIO disponibili localmente oppure avviati tramite Compose

## Avvio locale

### Installazione

```bash
git clone https://github.com/fabrix-87/mini-erp.git
cd mini-erp
bun install
```

### Configurazione

```bash
cp .env.example .env
cp packages/backend/.env.example packages/backend/.env
cp packages/frontend/.env.example packages/frontend/.env.local
```

Controllare soprattutto `DATABASE_URL`, i segreti JWT e gli endpoint di Redis/MinIO. I valori di sviluppo predefiniti sono documentati nei rispettivi file `.env.example`.

### Database e infrastruttura

Per avviare l'intero ambiente Docker:

```bash
docker compose up -d
```

In alternativa, avviare solo i servizi infrastrutturali e lanciare backend e frontend con Bun.

Dal package backend, le operazioni Prisma correnti usano Prisma 7:

```bash
cd packages/backend
bun run prisma7:generate
bun run prisma7:migrate
```

Prisma 8 è presente solo come preparazione a una migrazione futura e non deve essere usato nel workflow corrente.

### MinIO

Con MinIO attivo, provisionare il bucket delle immagini prodotto:

```bash
sh packages/backend/scripts/provision-minio.sh
```

Lo script crea o aggiorna il bucket configurato senza rimuovere gli oggetti esistenti.

### Server di sviluppo

È possibile avviare tutti i package dal root:

```bash
bun run dev
```

Oppure avviare i package separatamente:

```bash
# Terminale 1
cd packages/shared && bun run dev

# Terminale 2
cd packages/backend && bun run dev

# Terminale 3
cd packages/frontend && bun run dev
```

Il package shared deve essere compilato in watch mode quando backend o frontend consumano modifiche locali ai contratti.

## Script principali

### Root

```bash
bun run dev       # Avvia shared, backend e frontend in parallelo
bun run build     # Build sequenziale dei tre package
bun run check     # Type-check di shared, backend e frontend
bun test          # Test Bun
bun run clean     # Rimuove gli artefatti di build
```

### Backend

```bash
bun run dev
bun run test
bun run prisma7:generate
bun run prisma7:migrate
bun run build
bun run start
```

### Frontend

```bash
bun run dev
bun run build
bun run start
bun run lint
```

Il comando di lint è definito attualmente nel package frontend:

```bash
cd packages/frontend
bun run lint
```

### Shared

```bash
bun run dev
bun run build
bun run type-check
```

## Convenzioni architetturali

- Le operazioni tenant-scoped devono risolvere e autorizzare il tenant al confine HTTP.
- Le letture, scritture e relazioni Prisma devono rispettare tenant isolation e soft delete.
- I contratti riutilizzabili appartengono a `packages/shared`; backend e frontend non devono duplicarli.
- Le route frontend protette vivono in `app/(protected)`, mentre login e route pubbliche vivono in `app/(public)`.
- Le nuove mutation frontend usano Server Actions, invalidando o rivalidando le cache interessate.
- Il codice generato Prisma non deve essere modificato manualmente.

## Numerazione e codici gestionali

La numerazione automatica delle anagrafiche è centralizzata per tenant ed entità tramite `EntitySequence`. I tipi supportati sono `CUSTOMER`, `SUPPLIER`, `LEAD` e `MANUFACTURER`, con progressivi indipendenti e prefissi configurabili. I documenti mantengono una numerazione separata.

I codici manuali di categorie, vettori, magazzini e listini sono distinti dai codici generati delle anagrafiche e dai codici originali eventualmente forniti dai fornitori. I contratti condivisi normalizzano i codici in maiuscolo e rimuovono gli spazi esterni prima della validazione.

## Documentazione dei package

- [`@mini-erp/backend`](packages/backend/README.md) — API, persistenza, tenant isolation e workflow documentali
- [`@mini-erp/frontend`](packages/frontend/README.md) — route, componenti, form, data fetching e localizzazione
- [`@mini-erp/shared`](packages/shared/README.md) — validator, tipi, costanti e helper condivisi

## Verifica

Per i controlli locali usare gli script esistenti:

```bash
bun run check
bun test
```

Per il lint frontend:

```bash
cd packages/frontend && bun run lint
```

Non applicare migrazioni a database condivisi o di produzione durante la verifica ordinaria.

## Licenza

Distribuito con licenza [GNU AGPLv3](LICENSE).
