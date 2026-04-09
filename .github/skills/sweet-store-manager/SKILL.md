---
name: sweet-store-manager
description: >
  Skill de proyección arquitectónica y de desarrollo para el proyecto "Sweet Store Manager UI" o el nombre elegido por el usuario — 
  un sistema POS y de administración multi-tenant con modo offline-first. Úsala siempre que Isaac 
  hable de este proyecto, haga preguntas sobre el stack, quiera agregar funcionalidades, diseñar 
  módulos, resolver conflictos de sync, modelar esquemas Prisma, o tomar decisiones de arquitectura. 
  También activa para: autenticación multi-rol, inventario, ventas, reportes PDF/Excel, estrategias 
  de multi-tenancy, sincronización offline, migraciones, estructura de carpetas Next.js App Router, 
  o cualquier decisión técnica relacionada con este sistema. Si la conversación toca el POS, el 
  sistema de tiendas, los roles SUPER_ADMIN/ADMIN/ENCARGADO/VENDEDOR, o el sync diario — usa 
  esta skill.
---

# Sweet Store Manager — Skill de Proyección del Proyecto

Esta skill mantiene la visión completa del proyecto para asegurar coherencia arquitectónica en cada 
decisión de desarrollo. Antes de responder cualquier pregunta técnica, oriéntate con los principios 
y decisiones ya tomadas documentadas aquí.

---

## Visión del Proyecto

Sistema POS y administración para pequeñas y medianas tiendas (SMBs). Diseñado con dos pilares:

1. **Offline-first**: funciona sin internet; se sincroniza 1 vez al día en segundo plano.
2. **Multi-tenancy**: cada cliente (tienda) es un tenant aislado desde el diseño base.

---

## Stack Tecnológico (decisiones fijas)

| Capa | Tecnología |
|------|-----------|
| Framework | Next.js 16 — App Router |
| UI | React 19 + TailwindCSS |
| Auth | NextAuth v5 |
| ORM | Prisma |
| DB Cloud | Neon Postgres |
| DB Local | SQLite o PosgreSQL (via Prisma adapter) |
| Charts | Recharts |
| Reportes PDF | jsPDF |
| Reportes Excel | XLSX (SheetJS) |
| Validación | Zod |
| Sync | Custom engine (background, 1x/día) |

---

## Arquitectura Multi-Tenant

**Estrategia elegida: Shared schema + Row-Level Security (RLS)**

- Todas las tablas tienen `tenantId UUID NOT NULL` — sin excepciones.
- Neon Postgres con RLS activado: `USING (tenant_id = current_setting('app.tenant_id')::uuid)`.
- El middleware de Next.js inyecta `tenantId` en cada request a partir del JWT.
- Prisma no soporta RLS nativamente → usar `$executeRaw('SET LOCAL app.tenant_id = ...')` al inicio de cada transacción.
- Un solo schema de Prisma → migraciones aplican a todos los tenants a la vez.

**Nunca usar autoincrement como PK.** Siempre `cuid()` o `uuid()` para que el cliente pueda generar IDs offline sin colisión.

Para detalles completos de modelos → ver `references/schema.md`

---

## Arquitectura Offline-First

### Flujo general

```
[Usuario actúa] → [Escribe en SQLite o PostgreSQL local] → [Agrega a sync_queue]
                                                      ↓
                                          [Background job 1x/día]
                                                      ↓
                                    [Push cambios pendientes al servidor]
                                                      ↓
                                    [Pull cambios del servidor → merge]
                                                      ↓
                                    [Actualiza synced_at en registros]
```

### Tabla `sync_queue` (obligatoria en cliente)

```prisma
model SyncQueue {
  id        String   @id @default(cuid())
  entity    String   // "Product", "Sale", "Inventory", etc.
  entityId  String
  action    String   // "create" | "update" | "delete"
  payload   Json
  createdAt DateTime @default(now())
  syncedAt  DateTime?
  error     String?
}
```

### Resolución de conflictos

- Estrategia base: **last write wins** por `updatedAt`.
- Excepción crítica: `Sale` y movimientos de `Inventory` son **append-only** — nunca se sobreescriben, solo se cancelan/ajustan con nuevos registros.
- Stock negativo: validar en el sync receiver del servidor; notificar al cliente si hay inconsistencia.

### Campos obligatorios en todos los modelos

```prisma
updatedAt DateTime @updatedAt
deletedAt DateTime?   // soft delete obligatorio
```

Para guía completa del sync engine → ver `references/sync.md`

---

## Roles y Permisos

| Rol | Scope | Capacidades principales |
|-----|-------|------------------------|
| `SUPER_ADMIN` | Global (todos los tenants) | Gestión de tenants, planes, auditoría global |
| `ADMIN` | Tenant | Todo dentro de su tienda, usuarios, config |
| `ENCARGADO` | Tenant | Inventario, productos, reportes, sin config |
| `VENDEDOR` | Tenant | Solo POS — crear ventas, consultar stock |

El `tenantId` siempre se resuelve del JWT. Un `SUPER_ADMIN` puede impersonar tenants para soporte.

Para matrix de permisos detallada → ver `references/roles.md`

---

## Módulos del Sistema

### Módulos implementados / en progreso

- **Productos**: CRUD con categorías y segmentos, precio por lista
- **Categorías y Segmentos**: árbol de clasificación de productos
- **Listas de Precio**: precios diferenciados por tipo de cliente o canal
- **Inventario**: stock actual, movimientos, ajustes
- **Ventas / POS**: transacción de venta con descuento de stock atómico
- **Reportes**: PDF (jsPDF) y Excel (XLSX) — ventas, inventario, productos
- **Usuarios**: CRUD multi-rol con alcance por tenant
- **Auth**: NextAuth v5, sesiones con `tenantId` y `role` en JWT

### Módulos planificados (multi-tenant / offline)

- **Tenant onboarding**: wizard de configuración inicial por tienda
- **Sync dashboard**: historial de sincronizaciones, errores, estado
- **Plan manager** (SUPER_ADMIN): gestión de planes y límites por tenant
- **Audit log**: registro de operaciones críticas con `tenantId` + `userId`

---

## Estructura de Carpetas (Next.js App Router)

```
src/
├── app/
│   ├── (auth)/              # Login, register — sin tenant context
│   ├── (dashboard)/         # Rutas protegidas con tenant context
│   │   ├── products/
│   │   ├── inventory/
│   │   ├── sales/
│   │   ├── reports/
│   │   └── settings/
│   └── api/
│       ├── auth/            # NextAuth handlers
│       ├── sync/            # Endpoint de sync (push/pull)
│       └── [module]/        # REST handlers por módulo
├── components/
│   ├── ui/                  # Componentes base (Tailwind)
│   └── [module]/            # Componentes por dominio
├── lib/
│   ├── prisma.ts            # Cliente Prisma (cloud)
│   ├── prisma-local.ts      # Cliente Prisma (SQLite o PostgreSQL local)
│   ├── auth.ts              # Config NextAuth v5
│   ├── tenant.ts            # Resolución de tenantId del JWT
│   └── sync/
│       ├── engine.ts        # Orquestador del sync
│       ├── push.ts          # Lógica de push al servidor
│       ├── pull.ts          # Lógica de pull desde servidor
│       └── conflict.ts      # Resolución de conflictos
├── schemas/                 # Zod schemas por módulo
├── services/                # Lógica de negocio (agnóstica de UI)
│   ├── local/               # Operaciones sobre SQLite o PostgreSQL local
│   └── remote/              # Operaciones sobre Neon (admin/sync)
└── middleware.ts            # Tenant resolver + auth guard
```

---

## Principios de Desarrollo

1. **Local first**: toda escritura va a SQLite o PostgreSQL local primero, luego a la cola de sync.
2. **Tenant en todo**: ninguna query puede ejecutarse sin `tenantId` en scope.
3. **IDs universales**: `cuid()` siempre — nunca `autoincrement`.
4. **Soft delete**: `deletedAt` en lugar de `DELETE` — esencial para sync.
5. **Zod en la frontera**: validar en el edge (API routes y forms), no en los servicios internos.
6. **Tipado end-to-end**: inferir tipos de Prisma y Zod, nunca tipos manuales duplicados.
7. **Reportes stateless**: jsPDF y XLSX se generan en el cliente con datos ya cargados.
8. **Sin magia en el sync**: el sync engine es explícito y loggeable — cada operación tiene trazabilidad.

---

## Referencias Adicionales

Cuando necesites profundidad en un área específica, lee el archivo correspondiente:

- `references/schema.md` — Modelos Prisma completos con anotaciones
- `references/sync.md` — Protocolo de sync detallado, errores, retry logic
- `references/roles.md` — Matrix de permisos por rol y módulo
- `references/api.md` — Contratos de los endpoints de sync y API REST
- `references/roadmap.md` — Estado actual y prioridades de desarrollo
