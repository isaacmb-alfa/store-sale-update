# Roadmap — Sweet Store Manager

Estado actual del proyecto y prioridades de desarrollo. Actualizar este archivo
cuando un módulo cambie de estado o se agreguen nuevas decisiones.

---

## Estado General

El proyecto está en su fase de **rediseño desde cero** con foco en:
- Multi-tenancy desde la base (Shared + RLS)
- Offline-first con sync 1x/día
- Arquitectura escalable para SMBs

---

## Módulos: Estado Actual

### ✅ Diseñados / En progreso (versión anterior)
Estos módulos existen en la versión previa y se están portando con la nueva arquitectura:

- Gestión de Productos (CRUD + categorías + segmentos)
- Listas de Precio
- Inventario con movimientos de stock
- Ventas / POS con descuento atómico de stock
- Reportes PDF (jsPDF) y Excel (XLSX)
- Usuarios multi-rol
- Autenticación (NextAuth v5)

### 🔨 Nuevos (requieren diseño desde cero)

| Módulo | Prioridad | Descripción |
|--------|-----------|-------------|
| Multi-tenant base | P0 | Schema + RLS + middleware tenant resolver |
| Offline SQLite o PosgresSQL local | P0 | Prisma adapter SQLite o PosgresSQL + sync_queue |
| Sync engine cliente | P0 | Push/pull + conflict resolution |
| Sync API servidor | P0 | Endpoints /api/sync/push y /pull |
| Tenant onboarding | P1 | Wizard de configuración inicial |
| Sync dashboard | P1 | Historial, errores, sync manual |
| Plan manager | P2 | SUPER_ADMIN: gestión de planes |
| Audit log | P2 | Registro de operaciones críticas |
| Schema versioning local | P1 | Migraciones SQLite o PosgresSQL en cliente |

---

## Decisiones de Arquitectura Tomadas

| Decisión | Alternativa rechazada | Razón |
|----------|----------------------|-------|
| Shared schema + RLS | Schema por tenant | Migraciones más simples, escalable para SMBs |
| SQLite o PosgresSQL local | IndexedDB / PouchDB | Prisma conocido, tipado, consistente con cloud |
| cuid() como PK | autoincrement | IDs generables offline sin colisión |
| Soft delete obligatorio | Hard delete | Necesario para sync correcto |
| Sync 1x/día background | Sync en tiempo real | Reduce saturación, más simple, suficiente para POS |
| Last write wins | Merge field-by-field | Suficiente para catálogo; ventas son append-only |
| jsPDF + XLSX en cliente | Server-side PDF | No requiere servidor, funciona offline |

---

## Próximos Pasos Recomendados (orden sugerido)

1. **Prisma schema base** con todos los modelos + `tenantId` + campos de sync
2. **Middleware tenant resolver** en Next.js
3. **Doble cliente Prisma** (cloud: Neon, local: SQLite o PosgresSQL)
4. **SyncQueue model** y helper `enqueue()`
5. **Portar módulo Productos** con nueva arquitectura
6. **Sync engine básico** (push first, pull después)
7. **Portar módulos restantes** uno por uno
8. **Tenant onboarding wizard**
9. **Sync dashboard**
10. **Plan manager + audit log**

---

## Notas de Migración desde Versión Anterior

- Los IDs de la versión anterior son `autoincrement` — en la nueva versión usar `cuid()` siempre.
- El schema anterior no tiene `tenantId` — agregar a todos los modelos desde el inicio.
- Los modelos anteriores pueden no tener `deletedAt` — revisar y agregar.
- La lógica de ventas existente puede reutilizarse si se adapta al patrón append-only.
- Los reportes PDF/Excel pueden reutilizarse casi sin cambios.

---

## Consideraciones de Deployment

- **Servidor**: Vercel (Next.js nativo) + Neon Postgres
- **Cron sync**: `vercel.json` crons para trigger diario por tenant
- **Variables de entorno necesarias**:
  - `DATABASE_URL` — Neon Postgres connection string
  - `LOCAL_DATABASE_URL` — SQLite o PosgresSQL path para cliente
  - `NEXTAUTH_SECRET`
  - `NEXTAUTH_URL`
- **Límites de plan Vercel a considerar**: cron jobs disponibles desde Pro
