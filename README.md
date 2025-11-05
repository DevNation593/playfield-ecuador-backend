# PlayField Ecuador Backend

Multi-tenant SaaS platform for managing sports field bookings, built with NestJS + TypeScript + Prisma + PostgreSQL + Redis + **Supabase**.

> **🚀 Actualizado Octubre 2025**: 
> - ✅ Todas las dependencias actualizadas a versiones estables recientes
> - ✅ **Migrado completamente a Supabase** (PostgreSQL + Auth + Storage)
> - ✅ **Sistema de autenticación: SOLO Supabase Auth** 🎯
> - ✅ Storage con Supabase (AWS S3 completamente removido)
> - ✅ JWT tradicional completamente removido

## Features

- **Multi-tenancy**: tenant isolation by subdomain or token metadata, enforced at Prisma extension level
- **Auth con Supabase**: 🆕 **SOLO Supabase Auth**
  - 🔐 Email/Password authentication
  - 🔑 OAuth providers (Google, Facebook, Apple, etc.)
  - ✨ Magic Links
  - 📱 Phone authentication
  - 🛡️ Multi-factor Authentication (MFA)
  - RBAC completo (OWNER, MANAGER, OPERATOR, VIEWER, CUSTOMER)
- **Database**: **Supabase PostgreSQL** con connection pooling
- **Storage**: **Supabase Storage** para fotos de canchas (AWS S3 completamente removido)
- **Venues & Fields**: CRUD con URLs de Supabase Storage
- **Availability**: 30-min slot generation with pricing rules, blackouts, and overlap checks
- **Bookings**: Redis-based locking to prevent double booking, status transitions (DRAFT → PENDING → CONFIRMED/CANCELLED)
- **Payments**: Stripe Checkout integration, webhook handling with idempotency
- **Billing (SaaS)**: Stripe Billing subscriptions, plan limits, tenant activation/suspension via webhooks
- **Reports**: occupancy and revenue aggregates by date range and venue
- **Admin**: global metrics (active tenants, MRR estimate)
- **Observability**: Pino structured logs, prom-client metrics, `/health` endpoint
- **Documentation**: Swagger UI at `/api`

## Requirements

- Node.js 18+
- pnpm 8+ (`npm install -g pnpm` if not installed)
- Docker (solo para Redis en desarrollo local)
- **Supabase Account** (gratis: https://app.supabase.com)
- Stripe account (for payments/billing)

## Quick Start

### 1. Clone and install

```bash
git clone <repo-url>
cd playfield-ecuador-backend
pnpm install
```

### 2. Setup Supabase Project

1. Crea una cuenta en https://app.supabase.com
2. Crea un nuevo proyecto
3. Espera a que se inicialice (2-3 minutos)
4. Ve a **Settings → API** y copia:
   - `Project URL` (ej: https://xxxxx.supabase.co)
   - `anon/public key`
   - `service_role key`
5. Ve a **Settings → Database** y copia la **Connection String** (Direct connection, puerto 5432)

### 3. Environment variables

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

Update the following in `.env`:

```bash
# Database - Supabase PostgreSQL
DATABASE_URL=postgresql://postgres.xxxxx:YOUR_PASSWORD@aws-X-us-east-X.pooler.supabase.com:5432/postgres

# Supabase (Auth + Storage + Database)
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Stripe
STRIPE_SECRET=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx

# App
WEBAPP_ORIGIN=http://localhost:3000
```

### 4. Start Redis (local development)

```bash
docker run -d --name redis -p 6379:6379 redis:7-alpine
```

O usa **Upstash Redis** (serverless) para producción.

### 5. Generate Prisma client and run migrations

```bash
pnpm run prisma:generate
pnpm run prisma:migrate
```

Esto creará todas las tablas en tu base de datos de Supabase.

### 6. Create Supabase Storage Bucket

**🚀 Quick Start (5 minutos):**

```bash
# Opción A: Guía interactiva completa
cat docs/STORAGE_QUICKSTART.md

# Opción B: Configuración automática
# 1. Crear bucket manualmente en Supabase (2 min)
# 2. Ejecutar script SQL (2 min)
cat docs/setup-storage-rls.sql
# 3. Probar (1 min)
./test-storage-rls.sh
```

**📚 Documentación completa:**
- [STORAGE_QUICKSTART.md](docs/STORAGE_QUICKSTART.md) - 🚀 Inicio rápido en 5 minutos
- [STORAGE_SETUP_GUIDE.md](docs/STORAGE_SETUP_GUIDE.md) - 📖 Guía paso a paso con imágenes
- [STORAGE_RLS_POLICIES.md](docs/STORAGE_RLS_POLICIES.md) - 🔐 Políticas de seguridad detalladas
- [setup-storage-rls.sql](docs/setup-storage-rls.sql) - 💾 Script SQL para ejecutar

**Configuración manual:**

1. Ve a tu proyecto en Supabase: https://app.supabase.com/project/YOUR_PROJECT_ID/storage/buckets
2. Click en **New Bucket**
3. Nombre: `field-photos`
4. Configuración:
   - Public: ✅ (o configura RLS)
   - File size limit: 5MB
   - Allowed MIME types: `image/*`
5. Crear políticas RLS para seguridad (ver [STORAGE_RLS_POLICIES.md](docs/STORAGE_RLS_POLICIES.md))

**Estructura de archivos:**
```
field-photos/
  └── {tenantId}/
      └── fields/
          └── {fieldId}-{timestamp}-{filename}.jpg
```

**Seguridad:**
- ✅ Lectura: Pública (cualquiera puede ver fotos)
- ✅ Subida: Solo OWNER/MANAGER/OPERATOR de su tenant
- ✅ Actualización: Solo OWNER/MANAGER/OPERATOR de su tenant
- ✅ Eliminación: Solo OWNER de su tenant

### 7. Start development server

```bash
pnpm run start:dev
```

The API will be available at `http://localhost:3000`.  
Swagger docs: `http://localhost:3000/api`

### 8. Verify Supabase Setup (Optional)

```bash
chmod +x verify-supabase.sh
./verify-supabase.sh
```

## Running Tests

```bash
pnpm test
```

Tests include:
- `availability.service.spec.ts`: slot generation logic
- `bookings.service.spec.ts`: booking creation with Redis locking and overlap checks

## Project Structure

```
src/
├── main.ts                   # Bootstrap
├── app.module.ts             # Root module
├── prisma.service.ts         # Prisma client with multi-tenant extension
├── redis.service.ts          # Redis client for locking
├── request-context.ts        # AsyncLocalStorage for tenant context
├── supabase/                 # 🆕 Supabase integration
│   ├── supabase.module.ts    # Supabase module
│   ├── supabase.service.ts   # Core Supabase client
│   ├── supabase-auth.service.ts      # Auth service
│   ├── supabase-auth.guard.ts        # Auth guard
│   ├── supabase-auth.controller.ts   # Auth endpoints
│   └── supabase-storage.service.ts   # Storage service
├── tenancy/
│   └── tenant.middleware.ts  # Resolve tenantId from subdomain or JWT
├── auth/                     # JWT auth tradicional
├── tenants/                  # Tenant CRUD
├── users/                    # User invite, role management
├── venues/                   # Venue CRUD
├── fields/                   # Field CRUD, Supabase Storage URLs
├── availability/             # Slot generation
├── bookings/                 # Booking creation/cancellation with Redis locks
├── payments/                 # Stripe Checkout, webhooks
├── billing/                  # Stripe Billing subscriptions, webhooks
├── reports/                  # Occupancy and revenue reports
├── admin/                    # Provider metrics
├── health/                   # Health check endpoint
├── logger/                   # Pino logger
└── metrics/                  # Prometheus metrics registry
```

## API Endpoints

### 🆕 Supabase Auth (Únicos Endpoints Activos)
- `POST /supabase/auth/signup` - Register new user with Supabase
- `POST /supabase/auth/signin` - Login with Supabase
- `GET /supabase/auth/me` - Get current user (requires Supabase token)
- `POST /supabase/auth/signout` - Logout

> **⚠️ Endpoints `/auth/*` Legacy Removidos:**
> Los endpoints tradicionales de JWT (`/auth/register`, `/auth/login`, `/auth/me`) han sido completamente removidos. 
> Usar únicamente los endpoints de Supabase Auth listados arriba.

### Tenants
- `GET /tenants/:id` - Get tenant
- `POST /tenants` - Create tenant
- `PATCH /tenants/:id` - Update tenant

### Users
- `POST /users/invite` - Invite user by email
- `PATCH /users/:id/role` - Update user role
- `GET /users` - List users in tenant

### Venues
- `GET /venues` - List venues
- `POST /venues` - Create venue
- `PUT /venues/:id` - Update venue

### Fields
- `GET /fields?venueId=...` - List fields
- `POST /fields` - Create field
- `PUT /fields/:id` - Update field
- `POST /fields/upload-url` - Get Supabase Storage upload path
- `GET /fields/photo/:path` - Get photo public URL

### Availability
- `GET /fields/:id/availability?date=YYYY-MM-DD` - Get available slots

### Bookings
- `POST /bookings` - Create booking (with Redis lock)
- `PATCH /bookings/:id/cancel` - Cancel booking
- `GET /bookings` - List bookings

### Payments
- `POST /payments/checkout` - Create Stripe Checkout session
- `POST /payments/webhooks` - Stripe payment webhook (idempotent)

### Billing (SaaS)
- `POST /billing/subscribe` - Subscribe tenant to plan
- `POST /billing/webhooks` - Stripe Billing webhook (activate/suspend tenant)

### Reports
- `GET /reports/occupancy?from=...&to=...&venueId=...` - Occupancy report
- `GET /reports/revenue?from=...&to=...&venueId=...` - Revenue report

### Admin
- `GET /admin/metrics` - Global SaaS metrics

### Health
- `GET /health` - Health check

## Multi-Tenant Enforcement

1. **Middleware** (`TenantMiddleware`): resolves `tenantId` from subdomain (e.g., `acme.playfield.com` → `acme`) or from JWT payload.
2. **Prisma Extension** (`PrismaService.onModuleInit`): injects `tenantId` filter into all queries for models with `tenantId` field (migrated from middleware to extensions API).
3. **RequestContext** (AsyncLocalStorage): stores `tenantId` per request for use by Prisma extension.

All services automatically scope queries to the current tenant. Guards can be added to further restrict by role.

## Supabase Features Available

### 🔐 Authentication
- Email/Password (implemented)
- OAuth Providers (Google, GitHub, etc.) - configurable
- Magic Links - configurable
- Phone Auth - configurable
- Multi-factor Authentication (MFA) - configurable

### 💾 Storage
- CDN global distribution
- Image transformations
- Automatic optimization
- Public and private buckets
- RLS policies

### 🗄️ Database
- PostgreSQL managed
- Auto-scaling
- Point-in-time recovery
- Connection pooling
- Realtime subscriptions (optional)

### 📊 Dashboard
- Table Editor
- SQL Editor
- Authentication management
- Storage browser
- Real-time logs

## Production Checklist

- [x] ✅ Migrar a Supabase PostgreSQL
- [x] ✅ Migrar Storage a Supabase
- [x] ✅ Configurar Supabase Auth
- [x] ✅ Documentación completa de Storage con RLS
- [ ] ⚠️ Crear bucket `field-photos` en Supabase Storage (5 min - ver [STORAGE_QUICKSTART.md](docs/STORAGE_QUICKSTART.md))
- [ ] ⚠️ Configurar RLS policies en Supabase Storage (2 min - ejecutar [setup-storage-rls.sql](docs/setup-storage-rls.sql))
- [ ] ⚠️ Probar storage con `./test-storage-rls.sh`
- [ ] Replace default JWT secrets with strong random values
- [ ] Configure CORS (`WEBAPP_ORIGIN`)
- [ ] Set up Stripe webhook endpoints (use Stripe CLI for local dev)
- [ ] Add rate limiting (e.g., `@nestjs/throttler`)
- [ ] Set up monitoring and alerting (Sentry, Datadog, etc.)
- [ ] Migrar Redis a Upstash (serverless)
- [ ] Usar connection pooler de Supabase (puerto 6543) en producción
- [ ] Add integration tests for critical flows
- [ ] Set up CI/CD pipeline
- [ ] Enable HTTPS and security headers
- [ ] Review and test cancellation policies
- [ ] Add email service for user invites and notifications

## Documentation

- 📘 **[STORAGE_FINAL_SUMMARY.md](./docs/STORAGE_FINAL_SUMMARY.md)** - ✅ **Resumen Completo de Storage RLS (NUEVO)**
- 📘 **[STORAGE_DOCS_INDEX.md](./docs/STORAGE_DOCS_INDEX.md)** - 📚 **Índice Maestro de Documentación Storage**
- 📘 **[SUPABASE_ONLY_MIGRATION_COMPLETE.md](./SUPABASE_ONLY_MIGRATION_COMPLETE.md)** - ✅ **Migración a SOLO Supabase Auth (ACTUAL)**
- 📗 [CLEANUP_GUIDE.md](./CLEANUP_GUIDE.md) - Guía de decisión entre opciones de auth
- 📕 [SUPABASE_MIGRATION_COMPLETE.md](./SUPABASE_MIGRATION_COMPLETE.md) - Migración completa a Supabase
- 📙 [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) - Setup detallado de Supabase
- 📙 [SUPABASE_EXAMPLES.md](./SUPABASE_EXAMPLES.md) - Ejemplos de código
- 📙 [MIGRATION_TO_SUPABASE.md](./MIGRATION_TO_SUPABASE.md) - Cambios técnicos
- 📙 [DOCUMENTATION_INDEX.md](./DOCUMENTATION_INDEX.md) - Índice completo de documentación
- 📚 [UPGRADE_NOTES.md](./UPGRADE_NOTES.md) - Notas de actualización de dependencias

## License

MIT