<p align="center">
  <img src="./docs/images/banner.jpg" alt="Inspect Platform Banner" width="100%" />
</p>

<h1 align="center">Inspect Platform</h1>

<p align="center">
  <strong>Multi-tenant vehicle inspection, media verification, and market valuation platform</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/NestJS-11-E0234E?style=flat-square&logo=nestjs&logoColor=white" alt="NestJS 11" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=0f1115" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Prisma-7-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma 7" />
  <img src="https://img.shields.io/badge/PostgreSQL-17-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 17" />
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker Compose" />
</p>

---

## Overview

**Inspect** is a full-stack, multi-tenant vehicle inspection and workflow management platform built for organizations, banks, and financial institutions. It pairs a modular **NestJS API** with a bilingual (Arabic / English, RTL-ready) **React admin dashboard** to take inspections from initial request through field photo capture, reviewer verification, trim confirmation, market valuation, and PDF report generation.

### Key Capabilities

- **Multi-tenant access control** — Organization, bank, and branch scoping with role-based permissions (Admins, Reviewers, Field Representatives).
- **Guided inspection workflow** — Structured checklists, status lifecycle tracking, reshoot requests, and full audit history.
- **Media verification & storage** — S3 / Cloudflare R2-compatible photo storage with Sharp image processing and evidence review modals.
- **Vehicle specs & valuation** — Centralized brand/model/trim catalogs, verified mileage, condition specs, and atomic market valuation decisions.
- **Automated reporting** — Branded PDF inspection reports (Puppeteer + QR codes) and Excel exports (ExcelJS).
- **Bilingual UI (AR / EN)** — Full RTL support powered by `i18next`, dark/light themes, and responsive mobile-friendly drawers.

---

## Inspection Workflow

<p align="center">
  <img src="./docs/images/workflow.jpg" alt="Inspect Platform Inspection Pipeline" width="100%" />
</p>

1. **Request** — Create an inspection request with customer details and base vehicle information.
2. **Capture** — Field representative captures guided checklist photos (exterior, odometer, roof, interior, etc.).
3. **Review & Specs** — Reviewer inspects uploaded media, verifies mileage & specifications, or requests targeted reshoots.
4. **Valuation & Report** — Confirm the actual vehicle **trim**, record the proposed market value, approve the decision atomically, and export the inspection report.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | Node.js (v24+), NestJS 11 (Express), TypeScript 5.9 |
| **Database & ORM** | PostgreSQL 17, Prisma 7 (domain-split multi-file schema + `@prisma/adapter-pg`) |
| **Auth & Security** | Passport JWT, bcrypt, Cookie Parser, Helmet, `@nestjs/throttler` |
| **Storage & Media** | AWS S3 SDK (`@aws-sdk/client-s3`) / Cloudflare R2, Multer, Sharp |
| **Reporting & Export** | Puppeteer (PDF), QRCode, ExcelJS |
| **Logging** | Pino (`nestjs-pino`, `pino-http`, `pino-pretty`) |
| **Frontend** | React 19, Vite 8, React Router 7, TanStack Query 5, Tailwind CSS 4, Radix UI |
| **Forms & Charts** | React Hook Form, Zod, Recharts, Lucide & Phosphor Icons |
| **i18n & Theming** | `i18next`, `react-i18next` (AR/EN + RTL), `next-themes`, Sonner |
| **Containerization** | Docker (multi-stage builds), Docker Compose, Nginx (Alpine) |

---

## Getting Started

### Prerequisites

- **Docker & Docker Compose** (recommended for running the full stack)
- **Node.js v24+ & pnpm v10+** (for local development, tests, and linting)

### 1. Clone & Configure Environment

```bash
git clone <repository-url>
cd inspect
cp .env.example .env
```

Update secrets, database credentials, and storage settings in `.env` as needed.

### 2. Start the Full Stack with Docker

```bash
# Build images, run Prisma migrations & seed, and start all services
docker compose --profile migration up -d --build
```

### 3. Access the Services

| Service | URL |
|---|---|
| **Frontend App** | `http://localhost:80` |
| **NestJS API** | `http://localhost:18080/api/v1` |
| **Health Check** | `http://localhost:18080/health` |
| **PostgreSQL** | `localhost:5432` |

### 4. Common Docker Commands

```bash
# Stream live API logs
docker compose logs -f app

# Check migration & seed output
docker compose logs migration

# Stop containers
docker compose down

# Stop containers and wipe database volumes (full reset)
docker compose down -v
```

---

## Available Scripts

### Backend (`./package.json`)

| Script | Description |
|---|---|
| `pnpm run start:dev` | Start NestJS API in watch mode |
| `pnpm run build` | Compile NestJS app and Prisma seed script to `./dist` |
| `pnpm run migrate` | Run `prisma migrate dev` |
| `pnpm run seed` | Run `prisma db seed` |
| `pnpm run lint` / `lint:fix` | Run ESLint (with optional auto-fix) |
| `pnpm run format` | Format source and test files with Prettier |
| `pnpm run test` | Run unit tests (Jest) |
| `pnpm run test:watch` | Run unit tests in watch mode |
| `pnpm run test:cov` | Generate unit test coverage report |
| `pnpm run test:e2e` | Run end-to-end integration tests |

### Frontend (`./frontend/package.json`)

| Script | Description |
|---|---|
| `pnpm --dir frontend dev` | Start Vite dev server |
| `pnpm --dir frontend build` | Type-check (`tsc -b`) and build for production |
| `pnpm --dir frontend lint` | Run `oxlint` |
| `pnpm --dir frontend preview` | Preview the production build locally |

---

## Project Structure

```text
inspect/
├── docs/                 # Extended guides & README visual assets
│   └── images/           # Banner and workflow diagrams
├── frontend/             # React 19 + Vite 8 admin application
│   └── src/
│       ├── components/   # Shared UI primitives & error views
│       ├── features/     # Domain modules (inspection requests, media, settings)
│       ├── lib/          # API client, i18n, error helpers, utilities
│       └── routes/       # Page-level routes
├── prisma/               # Multi-file Prisma schema, migrations & seeds
│   ├── migrations/       # SQL migration history
│   ├── models/           # Domain-split schema files
│   ├── seeds/            # Domain seeders
│   └── seed.ts           # Root seed entrypoint
├── src/                  # NestJS 11 modular backend
│   ├── bootstrap/        # App bootstrap & middleware setup
│   ├── config/           # Typed environment configuration & validation
│   ├── database/         # PrismaService & database module
│   ├── health/           # Health check endpoints (/health)
│   ├── identity/         # Authentication, users, roles & permissions
│   ├── inspection/       # Requests, checklists, reviews & valuations
│   ├── media/            # Uploads, S3/R2 integration & image processing
│   ├── organization/     # Organizations, banks & branch hierarchies
│   ├── process/          # Process-level exception handlers
│   ├── reporting/        # PDF report & Excel export generation
│   ├── shared/           # Cross-cutting guards, filters & decorators
│   ├── vehicle/          # Brands, models, trims & specifications
│   ├── app.module.ts     # Root module
│   └── main.ts           # Entrypoint
├── test/                 # End-to-end tests
├── docker-compose.yml    # Full-stack container orchestration
├── Dockerfile            # Multi-stage production build
└── package.json          # Backend dependencies & scripts
```

---

## Further Documentation

- [Architecture](./docs/architecture.md)
- [Authentication & Authorization](./docs/authentication.md)
- [Business Workflows](./docs/business-workflows.md)
- [Database Design](./docs/database.md)
- [Deployment Guide](./docs/deployment.md)
