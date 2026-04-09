---
name: sweet-store-template
description: >
  Lineamientos completos para depurar, auditar, empaquetar y vender el proyecto
  Sweet Store Manager UI como plantilla comercial replicable. Usar esta skill
  SIEMPRE que se trabaje en Sweet Store Manager y la tarea involucre alguna de
  las siguientes actividades: preparar la plantilla para venta, limpiar el repo,
  auditar código React/Next.js (React Doctor), configurar variables de entorno,
  diseñar el sistema multitenancy, configurar PostgreSQL local para desarrollo,
  estructurar el seed de datos, escribir documentación del producto, definir
  versiones o roadmap comercial, o validar que el proyecto esté listo para
  empaquetarse. También aplica cuando el usuario mencione términos como
  "template", "plantilla", "empaquetar", "React Doctor", "multitenancy",
  "tenant", "schema aislado", "seed", "validate-template" o "lineamientos"
  en el contexto de este proyecto.
---

# Sweet Store Manager UI — Skill de Lineamientos Comerciales

**Stack:** Next.js 16 (App Router) · React 19 · TailwindCSS · NextAuth v5 ·
Prisma + PostgreSQL (local/dev) · Recharts · jsPDF · XLSX · Zod

> Leer `references/multitenancy.md` cuando la tarea involucre arquitectura
> multi-tenant, aislamiento de datos por tenant, o configuración de base
> de datos local. Leer `references/react-doctor.md` para auditoría y
> reparación de código. Leer `references/packaging.md` para el proceso
> completo de depuración y empaquetado comercial.

---

## 1. Filosofía y Objetivos

### Tres promesas que la plantilla DEBE cumplir
1. **Zero-config startup** — de `git clone` a `npm run dev` en menos de 10 min
2. **Personalizable sin tocar el núcleo** — todo lo que cambia por cliente va en `/src/config/` o `.env`
3. **Escala sin deuda técnica** — arquitectura limpia desde el día uno

### Perfiles de comprador
| Perfil | Motivación |
|--------|-----------|
| Desarrollador freelance | Ahorra semanas, paga por una base sólida |
| Agencia de software | White-label para clientes de retail/PYME |
| Founder técnico | Base para su propio SaaS de gestión de tienda |
| Estudiante avanzado | Aprende arquitectura real Next.js + Prisma |

### Regla de oro
> El 80% de los malos reviews de plantillas son por setup confuso, no por bugs.
> **La experiencia del primer arranque ES el producto.**

---

## 2. Sistema de Variables de Entorno

### Regla central
> Si un valor cambia entre entornos (dev / staging / prod), va en `.env`. **Nunca en el código.**

### Variables requeridas (`.env.example`)
| Variable | Descripción |
|----------|------------|
| `DATABASE_URL` | PostgreSQL local en dev: `postgresql://user:pass@localhost:5432/sweet_store_dev` |
| `NEXTAUTH_SECRET` | `openssl rand -base64 32` — mínimo 32 chars |
| `NEXTAUTH_URL` | `http://localhost:3000` en dev |
| `GOOGLE_CLIENT_ID` | Opcional — dejar vacío para deshabilitar Google Auth |
| `GOOGLE_CLIENT_SECRET` | Opcional — dejar vacío para deshabilitar Google Auth |
| `SUPER_ADMIN_EMAIL` | Email del primer SUPER_ADMIN generado por seed |
| `SUPER_ADMIN_PASSWORD` | Password del seed — **cambiar en producción** |

### Variables opcionales / personalizables
| Variable | Default |
|----------|---------|
| `NODE_ENV` | `development` |
| `NEXT_PUBLIC_APP_NAME` | `Sweet Store Manager` |
| `NEXT_PUBLIC_CURRENCY` | `$` |
| `NEXT_PUBLIC_LOCALE` | `es-MX` |
| `MAX_FILE_SIZE_MB` | `5` |
| `SESSION_MAX_AGE_HOURS` | `8` |

### Patrón obligatorio: `app.config.ts`
- **Un solo archivo** lee `process.env` — `/src/config/app.config.ts`
- Ningún otro archivo accede a `process.env` directamente
- Exporta valores tipados
- Implementar `validateEnv()` que corre al arrancar el servidor:
  - Lista variables obligatorias
  - Mensaje claro indicando qué falta y un valor de ejemplo
  - `process.exit(1)` si falta algo crítico (detectable por CI/CD)

---

## 3. Arquitectura de Carpetas

```
/src/config/          ← app.config.ts, roles.ts, labels.ts, routes.ts
/src/lib/             ← prisma singleton, auth helpers, formatters
/src/components/ui/   ← Button, Input, Badge, Modal (atómicos)
/src/components/features/ ← ProductCard, SaleForm, StockBadge (dominio)
/src/app/api/         ← API Routes por recurso: /products, /sales, /users
/src/app/(dashboard)/ ← Rutas privadas admin con layout compartido
/src/app/(pos)/       ← Rutas POS con su propio layout
/prisma/              ← schema.prisma, migrations/, seed.ts
/scripts/             ← validate-template, backup, diagnóstico
/docs/                ← README, SETUP, CUSTOMIZATION, DEPLOYMENT, FAQ
/public/              ← logo.*, favicons (reemplazables por el usuario)
```

### Qué PUEDE cambiar el usuario sin riesgo
- Logo, colores, fuentes (`tailwind.config.ts` + `/public/logo.*`)
- Nombre de la app (`NEXT_PUBLIC_APP_NAME`)
- Moneda y locale (`NEXT_PUBLIC_CURRENCY`, `NEXT_PUBLIC_LOCALE`)
- Roles y permisos (`src/config/roles.ts`)
- Categorías/segmentos iniciales (`prisma/seed.ts`)
- Textos y etiquetas de UI (`src/config/labels.ts`)

### Qué NO debe modificar sin entender el impacto
- Schema de Prisma (rompe migrations existentes)
- Lógica de transacciones de venta y stock
- Middleware de autenticación y autorización
- Estructura de API Routes (breaking change para integraciones)

---

## 4. Multitenancy — Resumen Ejecutivo

> Ver `references/multitenancy.md` para la guía completa con código.

**Estrategia recomendada: Schema-per-tenant en PostgreSQL**

Cada tenant (tienda/cliente) tiene su propio schema de PostgreSQL:
```
public        ← tablas globales: tenants, users, plans
tenant_abc123 ← tablas del tenant: products, sales, inventory...
tenant_xyz789 ← tablas del tenant: products, sales, inventory...
```

### Decisión de aislamiento
| Necesidad | Estrategia |
|-----------|-----------|
| Dev local simple | Row-level con `tenantId` en cada tabla |
| Producción con datos sensibles | Schema-per-tenant (recomendada) |
| Alta escala / SaaS | Database-per-tenant |

### Variables de entorno para multitenancy
```env
# Dev local (PostgreSQL)
DATABASE_URL=postgresql://postgres:password@localhost:5432/sweet_store_dev
SHADOW_DATABASE_URL=postgresql://postgres:password@localhost:5432/sweet_store_shadow

# Multitenancy
DEFAULT_TENANT_SCHEMA=public
TENANT_SCHEMA_PREFIX=tenant_
```

### PrismaClient singleton con tenant dinámico
```typescript
// src/lib/prisma.ts
import { PrismaClient } from '@prisma/client'

const globalForPrisma = global as unknown as { prisma: PrismaClient }

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error'] : ['error'],
})

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

export async function getPrismaForTenant(tenantSchema: string) {
  return prisma.$extends({}) // + SET search_path via middleware
}
```

---

## 5. React Doctor — Resumen de Auditoría

> Ver `references/react-doctor.md` para el checklist completo con ejemplos de código.

### Top 10 patrones que DEBEN corregirse antes de empaquetar

| Patrón problemático | Impacto | Corrección |
|--------------------|---------|-----------|
| `useEffect` sin dependencias | Loop infinito | Agregar array correcto |
| `'use client'` innecesario | Boundary equivocado | Mover a Server Component |
| Hydration mismatch | Error en primer render | `suppressHydrationWarning` o `dynamic()` |
| Keys duplicadas en listas | Renders impredecibles | IDs únicos, nunca `index` |
| Fetch sin error handling | Falla silenciosa | `try/catch` + estados de error |
| `any` en TypeScript | Pierde type safety | Tipar o usar `unknown` |
| `console.log` en producción | Expone datos | Remover o usar logger |
| Imágenes sin `next/image` | LCP degradado | Migrar a `<Image />` |
| `href` hardcodeados | Links rotos | Constantes de rutas centralizadas |
| Prisma client en cada request | Agota conexiones | Singleton en `lib/prisma.ts` |

### Checklist rápido antes de empaquetar
- [ ] `eslint --max-warnings 0` pasa sin errores
- [ ] `tsc --noEmit` pasa sin errores
- [ ] `next build` completa sin warnings
- [ ] Cero `console.log` en archivos de `/src/app/` y `/src/lib/`
- [ ] Cero `any` explícito en TypeScript
- [ ] Todos los `useEffect` tienen array de dependencias
- [ ] PrismaClient es singleton en `lib/prisma.ts`
- [ ] Todas las API routes validan con Zod
- [ ] Middleware de NextAuth protege rutas privadas

---

## 6. Proceso de Empaquetado (7 Fases)

> Ver `references/packaging.md` para comandos y scripts completos.

| Fase | Acción | Entregable |
|------|--------|-----------|
| 1. Limpieza | Eliminar `.env`, `node_modules/`, `.next/`, logs | Repo limpio |
| 2. React Doctor | Ejecutar checklist completo | Cero warnings en consola |
| 3. Variables | `.env.example` completo + `app.config.ts` | Setup < 10 min |
| 4. Seed | Datos demo representativos | App usable desde el primer run |
| 5. Documentación | README, SETUP.md, CUSTOMIZATION.md | Sin soporte básico necesario |
| 6. Testing manual | Flujo completo en máquina limpia | Zero issues en first run |
| 7. Empaquetado | Zip / repo privado / Gumroad | Producto listo para vender |

### Script `npm run validate-template`
Verifica automáticamente antes de cada release:
1. `.env` no existe en el repo
2. `.env.example` tiene todas las variables documentadas
3. `next build` pasa sin errores
4. Seed corre en base de datos limpia
5. No hay `console.log` en producción
6. ESLint con zero errors
7. TypeScript compila sin errores (`tsc --noEmit`)

---

## 7. Seed de Calidad

El seed es la primera impresión de la funcionalidad. Mínimo requerido:

- **20 productos** con imágenes placeholder y precios realistas
- **3-5 categorías** y **2-3 segmentos** con relaciones correctas
- **1-2 price lists** activos con productos asignados
- **5-10 ventas** históricas con movimientos de stock
- **1 usuario por rol:** `SUPER_ADMIN`, `ADMIN`, `ENCARGADO`, `VENDEDOR`
- Los reportes deben mostrar **datos reales** (no pantallas vacías)

---

## 8. Mensajes de Error Amigables

| Error técnico | Mensaje amigable |
|--------------|-----------------|
| Unique constraint violation | "Este código de producto ya existe. Usa uno diferente." |
| Foreign key constraint | "No puedes eliminar esta categoría porque tiene productos activos." |
| Connection timeout | "No se pudo conectar a la base de datos. Verifica tu DATABASE_URL." |
| Unauthorized 401 | "Tu sesión expiró. Por favor vuelve a iniciar sesión." |
| Forbidden 403 | "No tienes permisos para realizar esta acción." |

---

## 9. Documentación Mínima del Producto

| Archivo | Contenido |
|---------|----------|
| `README.md` | Descripción, stack, features, screenshot, quick start 5 pasos, licencia |
| `SETUP.md` | Prerequisitos, instalación, Google Auth, primer run, seed |
| `CUSTOMIZATION.md` | Logo, colores, nombre, roles, moneda, textos UI |
| `DEPLOYMENT.md` | Deploy en Vercel + Neon (caso más común) |
| `CHANGELOG.md` | Historial de versiones con fecha |
| `FAQ.md` | Las 10 preguntas más frecuentes |

---

## 10. Roadmap y Precios

| Versión | Contenido | Precio |
|---------|-----------|--------|
| v1.0 Core | POS + Inventario + Reportes + Auth | $97 |
| v1.1 Roles+ | Roles granular + audit log | Gratis para v1.x |
| v2.0 Multi-tenant | Múltiples tiendas/sucursales | $149 |
| v2.1 Notificaciones | Stock bajo, ventas por email/webhook | Gratis para v2.x |
| v3.0 API Pública | REST API documentada | $197 |

### Métricas de éxito
- First run < 10 minutos
- Tasa de reembolso < 3%
- < 1 ticket de soporte por cada 10 ventas
- Reviews > 4.5/5
- Meta inicial: 10 ventas en 30 días
