# Sweet Store Manager UI — Descripción técnica

## Resumen ejecutivo

Sweet Store Manager UI es una interfaz administrativa y POS para gestión de tienda: productos, categorías, segmentos, precios, ventas/transacciones, reportes y usuarios. Está construida con Next.js (App Router), NextAuth para autenticación y Prisma/Neon (Postgres) como capa de persistencia.

Audiencia: desarrolladores del proyecto, administradores de la plataforma y evaluadores de seguridad/arquitectura.

---

## Alcance funcional (qué hace)

- Gestión de productos: crear, editar, listar, importar (CSV/XLSX), desactivar/eliminar.
- Gestión de categorías y segmentos: CRUD con validaciones y relaciones.
- Gestión de precios/price lists: asociar listas de precios por producto/segmento.
- Punto de venta (POS): crear ventas transaccionales que generan sale, saleItems y movimientos de stock.
- Inventario: movimientos de stock asociados a ventas y ajustes manuales.
- Reportes: reportes de ventas, productos más vendidos, movimientos y otros detalles exportables (PDF/Excel).
- Administración de usuarios: creación/edición/borrado de usuarios con roles (`SUPER_ADMIN`, `ADMIN`, `ENCARGADO`, `VENDEDOR` o similar).
- Scripts de mantenimiento: backup/restore, seed de datos, utilidades de diagnóstico.

---

## Stack técnico principal

- Frontend / Framework: Next.js 16 (App Router)
- UI: React 19 y TailwindCSS
- Autenticación: NextAuth v5 (Providers: Google y Credentials)
- ORM / DB: Prisma + Neon Postgres (`@neondatabase/serverless`, adaptador `@prisma/adapter-neon`)
- Otros: `bcryptjs` (hashing), `recharts` (gráficas), `xlsx`/`jspdf` (export), `ws` (WebSocket para Neon), `zod` (validación en runtime)

---

## Estructura del repositorio (resumen)

- `app/` — Rutas y páginas del App Router (layouts, rutas protegidas). Contiene `app/api/` con endpoints server.
- `components/` — Componentes UI organizados por dominio (ventas, inventario, categorias, layout, ui primitives).
- `hooks/` — Hooks personalizados (`useProducts`, `useSales`, `useSegments`, `usePrices`, etc.).
- `lib/` — Utilidades compartidas, cliente Prisma (`lib/prisma.ts`), tipos y helpers.
- `prisma/` — Esquema Prisma (`schema.prisma`), seeds y migraciones.
- `scripts/` — Scripts de mantenimiento (backup-db.js, restore-db.js, seed, create-super-admin, etc.).
- `backups/` — Backups JSON (contienen datos de ejemplo/producción; revisar por sensibilidad).
- `public/` — Assets estáticos.
- `styles/` — CSS global.
- Archivos de configuración: `next.config.mjs`, `tailwind.config.ts`, `tsconfig.json`, `package.json`.

---

## Endpoints (mapa y descripción)

> Nota: las rutas se encuentran bajo `app/api/` (App Router). A continuación se listan las rutas principales y su propósito.

- `app/api/products/route.ts` — GET: listar productos; POST: crear producto; otras operaciones relacionadas con import.
- `app/api/products/[id]/route.ts` — PUT: actualizar producto; DELETE: eliminar/desactivar.
- `app/api/products/import.ts` — POST: importación de productos (CSV/XLSX).

- `app/api/sales/route.ts` — POST: crear venta (transaccional: sale, saleItems, stockMovements); GET: listar últimas ventas.
- `app/api/sales/[id]/route.ts` — DELETE: eliminar venta (solo `SUPER_ADMIN` en la mayoría de casos).

- `app/api/categories/route.ts` — GET/POST: listado y creación de categorías.
- `app/api/categories/[id]/route.ts` — PUT/DELETE: actualización y borrado (con restricciones si existen productos relacionados).

- `app/api/segments/route.ts` y `app/api/segments/[id]/route.ts` — CRUD sobre segmentos.

- `app/api/admin/users/route.ts` y `app/api/admin/users/[id]/route.ts` — endpoints para gestión de usuarios y permisos; acceso restringido a administradores.

- `app/api/reports/*` — Endpoints que entregan datos agregados para reportes de ventas, productos, movimientos y detalles exportables.

- `app/api/seed/route.ts`, `app/api/auth/seed/route.ts`, `app/api/db-test/route.ts`, `app/api/diag/route.ts` — endpoints de seed y diagnóstico (actualmente pueden ser accesibles desde el código; deben protegerse o deshabilitarse en producción).

Para cada endpoint: revisar si la autorización valida rol además de sesión; muchos endpoints requieren sesión, pero no todos validan rol específico.

---

## Flujo de autenticación (NextAuth)

- Archivo principal de configuración: `auth.ts` (configuración de providers, callbacks y adapter).
- Handler en: `app/api/auth/[...nextauth]/route.ts`.
- Providers:
  - `Google` (OAuth) — configurado con CLIENT_ID/CLIENT_SECRET (`<REDACTED>`).
  - `CredentialsProvider` — login email/contraseña validado contra `prisma.user` con `bcrypt`.
- Adapter: `PrismaAdapter(prisma)` (almacena cuentas/sesiones en la BD vía Prisma).
- Strategy: sesiones con JWT y callbacks que inyectan `id` y `role` en el token y en `session.user`.
- Variables de entorno relacionadas (existencia indicada; valores redacted):
  - `NEXTAUTH_SECRET` — secreto para NextAuth — `<REDACTED>`
  - `NEXTAUTH_URL` — URL de la app en producción (ej.: `https://mi-proyecto.vercel.app`) — **debe** ser HTTPS en producción.

---

## Prisma y Neon (persistencia)

- Cliente Prisma inicializado en: `lib/prisma.ts`.
- Uso del adaptador Neon / pooler: se usa `@neondatabase/serverless` y, en la inicialización, se ajusta la construcción de WebSocket para transacciones si aplica.
- Variables de entorno de DB (indicadas, no incluidas): `DATABASE_URL`, `DIRECT_URL`, `PGHOST`, `PGUSER`, `PGPASSWORD` — `<REDACTED>`.
- `prisma/schema.prisma` contiene los modelos principales: `User`, `Account`, `Session`, `VerificationToken` (NextAuth), y dominios: `Product`, `Category`, `Segment`, `PriceList`, `Sale`, `SaleItem`, `StockMovement`, entre otros.
- Scripts útiles (en `package.json`): `prisma:generate`, `prisma:seed`, `prisma:setup`.

---

## Componentes clave y hooks

- `components/auth-provider.tsx`, `components/theme-provider.tsx` — providers globales para sesión y tema.
- Layouts y navegación: `components/layout/Sidebar.tsx`, `components/layout/*`.
- Inventario/productos: `components/inventario/ProductForm.tsx`, `ProductTable.tsx`.
- Categorías/segmentos: `components/categorias/CategoryForm.tsx`, `components/segmentos/SegmentForm.tsx`.
- POS / ventas: `components/ventas/POSGrid.tsx`, vistas en `app/(auth)/ventas/`.
- Hooks: `hooks/useProducts.ts`, `hooks/useSales.ts`, `hooks/useSegments.ts`, `hooks/usePrices.ts` — encapsulan fetches y cache/local updates.

---

## Scripts operativos y utilitarios

- `scripts/backup-db.js` — crea backups en formato JSON en `/backups`.
- `scripts/restore-db.js` — restaura desde backups.
- `scripts/list-backups.js` — lista backups existentes.
- `scripts/create-super-admin.{js,ts}` — utilidad para crear un super admin inicial.
- `package.json` scripts más importantes:
  - `dev` — `next dev`
  - `build` — `next build`
  - `start` — `next start`
  - `prisma:generate`, `prisma:seed`, `prisma:setup`
  - `backup:db`, `restore:db`, `backups:list`

---

## Backups y manejo de datos sensibles

- El proyecto contiene una carpeta `backups/` con dumps JSON que incluyen usuarios y hashes de contraseña. Estos archivos son sensibles y **no** deberían estar en control de versiones públicas.
- Recomendación inmediata: mover backups fuera del repo, añadir patrones a `.gitignore`, eliminar historial sensible con `git filter-repo` o `bfg-repo-cleaner`, y rotar secretos/credenciales si han sido expuestas.

---

## Riesgos detectados (prioridad)

1. Exposición de backups con datos de usuarios (alta).  
2. Endpoints de seed/diagnóstico accesibles públicamente (alta).  
3. Autorización insuficiente en algunos endpoints (solo comprueban sesión, no rol) (alta).  
4. Posible inclusión de secretos en archivos `.env` dentro del repo (media-alta).  
5. Falta de controles de rate-limiting y logging en endpoints críticos (media).

---

## Recomendaciones inmediatas (acciones críticas)

- Eliminar de inmediato los backups sensibles del repo y rotar credenciales si estuvieron expuestas.
- Añadir `backups/` a `.gitignore` y mover backups a un almacenamiento seguro (S3, Secrets Manager o similar).
- Proteger o eliminar endpoints de seed/diagnóstico (`app/api/seed`, `app/api/diag`, etc.) en entornos de producción. Habilitarlos solo mediante scripts de despliegue o variables `ALLOW_SEED=true` para entornos de desarrollo.
- Auditar y reforzar comprobaciones de roles en endpoints que realizan borrados o cambios masivos (ventas, usuarios, productos).
- Mover variables sensibles a los secretos de Vercel (o la plataforma de despliegue) y no almacenarlas en el repositorio.
- Implementar pruebas automáticas básicas para endpoints críticos (ventas transaccionales, auth, backups/restore).

---

## Roadmap de mejoras sugeridas (priorizado)

1. Seguridad: limpiar backups, rotar secretos, proteger seed endpoints (1-2 días).
2. Autorización: aplicar middleware/guards basados en roles en API (2-4 días).
3. Tests: añadir pruebas unitarias e integradas para endpoints críticos (3-7 días).
4. Observabilidad: logging estructurado y alertas en errores críticos (2 días).
5. Infra: revisar uso de pooler en Neon y configuración para evitar cold-starts en endpoints serverless (1-2 días).
6. UX: optimizar flujo POS y manejo de errores en importaciones/exportaciones (2-4 días).

---

## Inventario de archivos clave (ruta → descripción)

- `package.json` — dependencias y scripts (dev/build/prisma/backup).
- `auth.ts` — configuración NextAuth (providers, callbacks, adapter).
- `app/api/auth/[...nextauth]/route.ts` — handler NextAuth API.
- `lib/prisma.ts` — inicialización de Prisma y ajustes para Neon (WebSocket).
- `prisma/schema.prisma` — modelos y enums del dominio.
- `app/api/products/route.ts` — endpoints productos.
- `app/api/products/[id]/route.ts` — operaciones por id producto.
- `app/api/sales/route.ts` — creación/listado ventas.
- `app/api/admin/users/route.ts` — gestión de usuarios (admin).
- `scripts/backup-db.js`, `scripts/restore-db.js` — backup y restore.
- `backups/` — backups JSON (contienen datos sensibles).
- `components/*` — componentes de UI por dominio (ventas, inventario, layout, forms).
- `hooks/*` — hooks de datos y utilidades para consumo de API.

---

## Próximos pasos propuestos

1. Revisar y aprobar este documento.  
2. Implementar las correcciones de seguridad críticas (eliminar backups, proteger seeds).  
3. Aplicar políticas de roles en endpoints y añadir pruebas para ventas y auth.  
4. Preparar checklist de despliegue (Vercel): variables `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `DATABASE_URL` en Secrets.

---

*Documento generado automáticamente como borrador técnico; confirmar si quieres que lo adapte a formato PDF, slides o que abra PR con los cambios sugeridos (por ejemplo `.gitignore` y eliminación de backups).*