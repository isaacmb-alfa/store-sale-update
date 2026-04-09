# Multitenancy — Guía Completa

Sweet Store Manager UI implementa **multitenancy con schema-per-tenant en PostgreSQL**.
En desarrollo se usa **PostgreSQL local**; en producción puede usarse Neon o cualquier
Postgres administrado.

---

## Estrategias de Aislamiento

### Comparativa

| Estrategia | Descripción | Cuándo usar |
|-----------|-------------|------------|
| **Row-level** | `tenantId` en cada tabla | Dev rápido, prototipos |
| **Schema-per-tenant** ✅ | Schema propio por tenant | Producción recomendada |
| **Database-per-tenant** | Base de datos propia | Enterprise, regulaciones estrictas |

**Recomendación para Sweet Store Manager:** Schema-per-tenant. Ofrece
aislamiento real sin la complejidad operacional de múltiples bases de datos.

---

## Setup Local — PostgreSQL

### 1. Instalar PostgreSQL localmente

```bash
# macOS
brew install postgresql@16
brew services start postgresql@16

# Ubuntu/Debian
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql

# Windows — usar installer oficial o WSL2 con Ubuntu
```

### 2. Crear base de datos y usuario de desarrollo

```sql
-- Conectar como superusuario
psql -U postgres

-- Crear usuario de desarrollo
CREATE USER sweet_dev WITH PASSWORD 'sweet_dev_password';
ALTER USER sweet_dev CREATEDB;

-- Crear base de datos principal
CREATE DATABASE sweet_store_dev OWNER sweet_dev;

-- Base de datos shadow (requerida por Prisma Migrate)
CREATE DATABASE sweet_store_shadow OWNER sweet_dev;

-- Dar permisos de schema
GRANT ALL PRIVILEGES ON DATABASE sweet_store_dev TO sweet_dev;
\q
```

### 3. Variables de entorno para dev local

```env
# .env.local (nunca commitear)
DATABASE_URL="postgresql://sweet_dev:sweet_dev_password@localhost:5432/sweet_store_dev"
SHADOW_DATABASE_URL="postgresql://sweet_dev:sweet_dev_password@localhost:5432/sweet_store_shadow"

# Multitenancy
DEFAULT_TENANT_SCHEMA="public"
TENANT_SCHEMA_PREFIX="tenant_"
MAX_TENANTS_FREE_PLAN=3
```

### 4. Verificar conexión

```bash
psql postgresql://sweet_dev:sweet_dev_password@localhost:5432/sweet_store_dev -c "\dt"
```

---

## Schema de Prisma — Estructura Multitenancy

### schema.prisma

```prisma
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["multiSchema", "postgresqlExtensions"]
}

datasource db {
  provider          = "postgresql"
  url               = env("DATABASE_URL")
  shadowDatabaseUrl = env("SHADOW_DATABASE_URL")
  schemas           = ["public"]
}

// ─── TABLAS GLOBALES (schema: public) ─────────────────────────────────────────

model Tenant {
  id         String   @id @default(cuid())
  slug       String   @unique  // usado como nombre de schema: tenant_{slug}
  name       String
  plan       Plan     @default(FREE)
  isActive   Boolean  @default(true)
  schemaName String   @unique  // ej: "tenant_abc123"
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
  users      TenantUser[]

  @@map("tenants")
  @@schema("public")
}

model User {
  id           String       @id @default(cuid())
  email        String       @unique
  name         String?
  passwordHash String?
  role         GlobalRole   @default(USER)
  createdAt    DateTime     @default(now())
  tenants      TenantUser[]

  @@map("users")
  @@schema("public")
}

model TenantUser {
  id       String     @id @default(cuid())
  userId   String
  tenantId String
  role     TenantRole @default(VENDEDOR)
  user     User       @relation(fields: [userId], references: [id])
  tenant   Tenant     @relation(fields: [tenantId], references: [id])

  @@unique([userId, tenantId])
  @@map("tenant_users")
  @@schema("public")
}

enum Plan {
  FREE
  PRO
  ENTERPRISE

  @@schema("public")
}

enum GlobalRole {
  SUPER_ADMIN
  USER

  @@schema("public")
}

enum TenantRole {
  ADMIN
  ENCARGADO
  VENDEDOR

  @@schema("public")
}
```

> **Nota:** Las tablas de dominio (products, categories, sales, inventory,
> price_lists, stock_movements) viven en el schema del tenant, creadas
> dinámicamente con SQL raw. No se modelan en schema.prisma.

---

## Gestión Dinámica de Schemas

### `src/lib/tenant-db.ts`

```typescript
import { prisma } from './prisma'

/**
 * Crea el schema y todas las tablas de dominio para un nuevo tenant.
 * Se llama una sola vez cuando se registra un tenant.
 */
export async function createTenantSchema(schemaName: string): Promise<void> {
  // 1. Crear el schema
  await prisma.$executeRawUnsafe(`CREATE SCHEMA IF NOT EXISTS "${schemaName}"`)

  // 2. Crear tablas de dominio en el schema del tenant
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "${schemaName}".categories (
      id         TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
      name       TEXT NOT NULL,
      slug       TEXT NOT NULL UNIQUE,
      is_active  BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS "${schemaName}".segments (
      id         TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
      name       TEXT NOT NULL,
      is_active  BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS "${schemaName}".products (
      id          TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
      sku         TEXT NOT NULL UNIQUE,
      name        TEXT NOT NULL,
      description TEXT,
      category_id TEXT REFERENCES "${schemaName}".categories(id),
      segment_id  TEXT REFERENCES "${schemaName}".segments(id),
      price       DECIMAL(10,2) NOT NULL DEFAULT 0,
      stock       INTEGER NOT NULL DEFAULT 0,
      is_active   BOOLEAN NOT NULL DEFAULT true,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS "${schemaName}".price_lists (
      id         TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
      name       TEXT NOT NULL,
      is_active  BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS "${schemaName}".price_list_items (
      id            TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
      price_list_id TEXT NOT NULL REFERENCES "${schemaName}".price_lists(id),
      product_id    TEXT NOT NULL REFERENCES "${schemaName}".products(id),
      price         DECIMAL(10,2) NOT NULL,
      UNIQUE(price_list_id, product_id)
    );

    CREATE TABLE IF NOT EXISTS "${schemaName}".sales (
      id           TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
      folio        TEXT NOT NULL UNIQUE,
      total        DECIMAL(10,2) NOT NULL,
      seller_id    TEXT NOT NULL,
      price_list_id TEXT,
      status       TEXT NOT NULL DEFAULT 'COMPLETED',
      created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS "${schemaName}".sale_items (
      id         TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
      sale_id    TEXT NOT NULL REFERENCES "${schemaName}".sales(id),
      product_id TEXT NOT NULL REFERENCES "${schemaName}".products(id),
      quantity   INTEGER NOT NULL,
      unit_price DECIMAL(10,2) NOT NULL,
      subtotal   DECIMAL(10,2) NOT NULL
    );

    CREATE TABLE IF NOT EXISTS "${schemaName}".stock_movements (
      id          TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
      product_id  TEXT NOT NULL REFERENCES "${schemaName}".products(id),
      type        TEXT NOT NULL, -- 'SALE' | 'ADJUSTMENT' | 'IMPORT'
      quantity    INTEGER NOT NULL,
      reference   TEXT,
      notes       TEXT,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `)

  console.log(`[Tenant] Schema "${schemaName}" creado exitosamente.`)
}

/**
 * Elimina el schema completo de un tenant (¡destructivo!).
 * Solo para SUPER_ADMIN o proceso de offboarding.
 */
export async function dropTenantSchema(schemaName: string): Promise<void> {
  if (!schemaName.startsWith('tenant_')) {
    throw new Error('Solo se pueden eliminar schemas con prefijo tenant_')
  }
  await prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`)
  console.log(`[Tenant] Schema "${schemaName}" eliminado.`)
}

/**
 * Ejecuta una query en el contexto de un tenant específico.
 */
export async function queryTenant<T>(
  schemaName: string,
  query: string,
  params: unknown[] = []
): Promise<T[]> {
  // Establecer search_path para la sesión
  await prisma.$executeRawUnsafe(`SET search_path TO "${schemaName}", public`)
  const result = await prisma.$queryRawUnsafe<T>(query, ...params)
  // Restaurar search_path
  await prisma.$executeRawUnsafe(`SET search_path TO public`)
  return result as T[]
}
```

---

## Resolución de Tenant por Request

### Estrategias disponibles

```
Subdominio:   tenant-abc.sweetstore.com  →  slug = "abc"
Header:       X-Tenant-Id: tenant_abc123
Path:         /t/abc/dashboard
Cookie/JWT:   session contiene tenantId
```

**Recomendado para Sweet Store Manager:** Subdominio en producción, header
`X-Tenant-Id` en desarrollo local.

### `src/lib/tenant-resolver.ts`

```typescript
import { headers } from 'next/headers'
import { prisma } from './prisma'
import type { Tenant } from '@prisma/client'

export async function resolveTenant(): Promise<Tenant | null> {
  const headersList = headers()

  // 1. Header explícito (dev / API)
  const tenantId = headersList.get('x-tenant-id')
  if (tenantId) {
    return prisma.tenant.findUnique({ where: { id: tenantId, isActive: true } })
  }

  // 2. Subdominio (producción)
  const host = headersList.get('host') ?? ''
  const subdomain = host.split('.')[0]
  if (subdomain && subdomain !== 'www' && subdomain !== 'app') {
    return prisma.tenant.findUnique({ where: { slug: subdomain, isActive: true } })
  }

  return null
}

export async function resolveTenantOrThrow(): Promise<Tenant> {
  const tenant = await resolveTenant()
  if (!tenant) throw new Error('Tenant no encontrado o inactivo')
  return tenant
}
```

### `src/middleware.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { auth } from './lib/auth'

export async function middleware(req: NextRequest) {
  const session = await auth()

  // Rutas públicas
  const publicPaths = ['/login', '/register', '/api/auth']
  if (publicPaths.some(p => req.nextUrl.pathname.startsWith(p))) {
    return NextResponse.next()
  }

  // Sin sesión → login
  if (!session) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  // Inyectar tenantId en headers para las rutas de API
  const response = NextResponse.next()
  if (session.user?.tenantId) {
    response.headers.set('x-tenant-id', session.user.tenantId)
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)']
}
```

---

## Seed Multitenancy — Desarrollo Local

### `prisma/seed.ts`

```typescript
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { createTenantSchema } from '../src/lib/tenant-db'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Iniciando seed...')

  // 1. Crear SUPER_ADMIN global
  const superAdminEmail = process.env.SUPER_ADMIN_EMAIL!
  const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD!

  const superAdmin = await prisma.user.upsert({
    where: { email: superAdminEmail },
    update: {},
    create: {
      email: superAdminEmail,
      name: 'Super Admin',
      passwordHash: await bcrypt.hash(superAdminPassword, 12),
      role: 'SUPER_ADMIN',
    },
  })

  // 2. Crear tenant de demo
  const schemaName = 'tenant_demo001'
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'demo' },
    update: {},
    create: {
      slug: 'demo',
      name: 'Tienda Demo',
      plan: 'PRO',
      schemaName,
    },
  })

  // 3. Crear schema del tenant
  await createTenantSchema(schemaName)

  // 4. Asignar SUPER_ADMIN como ADMIN del tenant demo
  await prisma.tenantUser.upsert({
    where: { userId_tenantId: { userId: superAdmin.id, tenantId: tenant.id } },
    update: {},
    create: {
      userId: superAdmin.id,
      tenantId: tenant.id,
      role: 'ADMIN',
    },
  })

  // 5. Crear usuarios de prueba por rol
  const roles = ['ADMIN', 'ENCARGADO', 'VENDEDOR'] as const
  for (const role of roles) {
    const email = `${role.toLowerCase()}@demo.sweetstore.test`
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        name: `Usuario ${role}`,
        passwordHash: await bcrypt.hash('password123', 12),
      },
    })
    await prisma.tenantUser.upsert({
      where: { userId_tenantId: { userId: user.id, tenantId: tenant.id } },
      update: {},
      create: { userId: user.id, tenantId: tenant.id, role },
    })
  }

  // 6. Datos de dominio en el schema del tenant
  await seedTenantData(schemaName, superAdmin.id)

  console.log('✅ Seed completado.')
}

async function seedTenantData(schemaName: string, sellerId: string) {
  // Categorías
  await prisma.$executeRawUnsafe(`
    INSERT INTO "${schemaName}".categories (id, name, slug)
    VALUES
      ('cat_001', 'Bebidas', 'bebidas'),
      ('cat_002', 'Snacks', 'snacks'),
      ('cat_003', 'Lácteos', 'lacteos')
    ON CONFLICT (slug) DO NOTHING
  `)

  // Productos (20 mínimo)
  const products = Array.from({ length: 20 }, (_, i) => ({
    id: `prod_${String(i + 1).padStart(3, '0')}`,
    sku: `SKU-${String(i + 1).padStart(4, '0')}`,
    name: `Producto Demo ${i + 1}`,
    price: (Math.random() * 100 + 10).toFixed(2),
    stock: Math.floor(Math.random() * 100) + 10,
    categoryId: ['cat_001', 'cat_002', 'cat_003'][i % 3],
  }))

  for (const p of products) {
    await prisma.$executeRawUnsafe(`
      INSERT INTO "${schemaName}".products (id, sku, name, price, stock, category_id)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (sku) DO NOTHING
    `, p.id, p.sku, p.name, p.price, p.stock, p.categoryId)
  }

  // Price list
  await prisma.$executeRawUnsafe(`
    INSERT INTO "${schemaName}".price_lists (id, name)
    VALUES ('pl_001', 'Lista General')
    ON CONFLICT DO NOTHING
  `)

  // 5 ventas históricas
  for (let i = 1; i <= 5; i++) {
    const saleId = `sale_00${i}`
    const folio = `V-${String(i).padStart(4, '0')}`
    await prisma.$executeRawUnsafe(`
      INSERT INTO "${schemaName}".sales (id, folio, total, seller_id)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (folio) DO NOTHING
    `, saleId, folio, (Math.random() * 500 + 50).toFixed(2), sellerId)

    // Sale items
    await prisma.$executeRawUnsafe(`
      INSERT INTO "${schemaName}".sale_items (id, sale_id, product_id, quantity, unit_price, subtotal)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT DO NOTHING
    `, `si_${i}_1`, saleId, `prod_00${i}`, 2, 25.00, 50.00)

    // Stock movement
    await prisma.$executeRawUnsafe(`
      INSERT INTO "${schemaName}".stock_movements (id, product_id, type, quantity, reference)
      VALUES ($1, $2, 'SALE', $3, $4)
      ON CONFLICT DO NOTHING
    `, `sm_${i}`, `prod_00${i}`, -2, folio)
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
```

---

## Comandos de Desarrollo Local

```bash
# Setup inicial completo
npm install
cp .env.example .env.local
# → Editar .env.local con tu DATABASE_URL local

# Crear tablas globales (schema public)
npx prisma migrate dev --name init

# Poblar datos de demo
npx prisma db seed

# Abrir Prisma Studio (solo tablas globales visibles)
npx prisma studio

# Ver tablas de un tenant específico
psql $DATABASE_URL -c "\dt tenant_demo001.*"

# Reset completo para dev (¡destructivo!)
npx prisma migrate reset --force
```

---

## Troubleshooting Común

| Error | Causa | Solución |
|-------|-------|---------|
| `ECONNREFUSED localhost:5432` | PostgreSQL no está corriendo | `brew services start postgresql@16` |
| `role "sweet_dev" does not exist` | Usuario no creado | Ejecutar los CREATE USER del setup |
| `schema "tenant_xxx" does not exist` | Tenant no inicializado | Llamar `createTenantSchema()` |
| `permission denied for schema` | Permisos insuficientes | `GRANT ALL ON SCHEMA tenant_xxx TO sweet_dev` |
| `shadow database` error en migrate | `SHADOW_DATABASE_URL` no configurado | Agregar variable al `.env.local` |
| PrismaClient duplicado en hot-reload | No es singleton | Usar patrón global en `lib/prisma.ts` |
