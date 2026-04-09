# Packaging — Proceso Completo de Empaquetado Comercial

Guía paso a paso para convertir el proyecto en un producto listo para vender.

---

## Las 7 Fases

### FASE 1 — Limpieza del Repo

```bash
# Archivos a eliminar SIEMPRE antes de empaquetar
rm -f .env .env.local .env.development.local
rm -rf node_modules/
rm -rf .next/
rm -f *.log logs/
rm -f prisma/dev.db  # si quedó algún SQLite de prueba
rm -rf exports/ backups/  # archivos generados por la app

# Verificar que .gitignore cubre todo lo necesario
cat .gitignore
```

#### `.gitignore` mínimo requerido
```gitignore
# Entorno
.env
.env.*
!.env.example

# Dependencias y build
node_modules/
.next/
dist/
build/

# Logs
*.log
logs/

# OS
.DS_Store
Thumbs.db

# IDE
.vscode/settings.json
.idea/

# Exports de la app (generados en runtime)
exports/
backups/
```

#### Archivos que SÍ deben estar en el repo
```
✅ .env.example        — completo y comentado
✅ .gitignore          — cubre todo lo sensible
✅ README.md           — descripción + quick start
✅ SETUP.md            — instrucciones detalladas
✅ CUSTOMIZATION.md    — guía de personalización
✅ DEPLOYMENT.md       — deploy en Vercel + Neon
✅ CHANGELOG.md        — historial de versiones
✅ FAQ.md              — 10 preguntas frecuentes
✅ LICENSE             — licencia comercial
✅ prisma/schema.prisma
✅ prisma/seed.ts
✅ prisma/migrations/  — todas las migrations
✅ scripts/validate-template.js
```

---

### FASE 2 — React Doctor

```bash
# Ejecutar auditoría completa
npm run doctor

# Si hay errores, ver references/react-doctor.md para correcciones
# No continuar hasta que todos los checks pasen
```

---

### FASE 3 — Variables de Entorno

#### `.env.example` completo con comentarios
```env
# ─────────────────────────────────────────────────────────────
# SWEET STORE MANAGER UI — Variables de Entorno
# Copiar este archivo como .env.local y completar los valores
# ─────────────────────────────────────────────────────────────

# ── BASE DE DATOS ──────────────────────────────────────────────
# PostgreSQL local (desarrollo):
# postgresql://USUARIO:PASSWORD@localhost:5432/NOMBRE_DB
#
# Neon (producción):
# postgresql://USER:PASS@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require
DATABASE_URL=""

# Requerida por Prisma Migrate (solo desarrollo local)
# Usar una base de datos separada para las migraciones shadow
SHADOW_DATABASE_URL=""

# ── AUTENTICACIÓN ──────────────────────────────────────────────
# Generar con: openssl rand -base64 32
NEXTAUTH_SECRET=""

# URL base de la aplicación
# Desarrollo: http://localhost:3000
# Producción: https://tu-dominio.com
NEXTAUTH_URL="http://localhost:3000"

# ── GOOGLE OAUTH (opcional) ────────────────────────────────────
# Dejar vacío para deshabilitar Google Auth y usar solo Credentials
# Crear en: https://console.cloud.google.com/apis/credentials
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""

# ── SUPER ADMIN (seed inicial) ─────────────────────────────────
# Credenciales del primer usuario administrador
# CAMBIAR INMEDIATAMENTE en producción después del primer login
SUPER_ADMIN_EMAIL="admin@example.com"
SUPER_ADMIN_PASSWORD="ChangeMe123!"

# ── MULTITENANCY ───────────────────────────────────────────────
DEFAULT_TENANT_SCHEMA="public"
TENANT_SCHEMA_PREFIX="tenant_"

# ── PERSONALIZACIÓN UI ─────────────────────────────────────────
# Estas variables se exponen al cliente (prefijo NEXT_PUBLIC_)
NEXT_PUBLIC_APP_NAME="Sweet Store Manager"
NEXT_PUBLIC_CURRENCY="$"
NEXT_PUBLIC_LOCALE="es-MX"

# ── LÍMITES Y CONFIGURACIÓN ───────────────────────────────────
MAX_FILE_SIZE_MB="5"
SESSION_MAX_AGE_HOURS="8"
```

---

### FASE 4 — Seed de Calidad

```bash
# Verificar que el seed corre en base de datos limpia
npx prisma migrate reset --force
npx prisma db seed

# Verificar que los reportes muestran datos (no pantallas vacías)
# Abrir: http://localhost:3000/dashboard/reports
```

#### Checklist del seed
- [ ] 20+ productos con precios realistas
- [ ] 3-5 categorías con relaciones correctas
- [ ] 2-3 segmentos activos
- [ ] 1-2 price lists con productos asignados
- [ ] 5-10 ventas históricas con movimientos de stock
- [ ] 1 usuario por cada rol: SUPER_ADMIN, ADMIN, ENCARGADO, VENDEDOR
- [ ] Los reportes muestran gráficas con datos reales

---

### FASE 5 — Documentación

#### Estructura mínima de `README.md`
```markdown
# Sweet Store Manager UI

> POS y panel administrativo completo para tiendas — Next.js 16 + Prisma + PostgreSQL

[Screenshot del dashboard aquí]

## Features
- ✅ Punto de venta (POS) transaccional
- ✅ Gestión de productos, categorías y segmentos
- ✅ Listas de precios por segmento
- ✅ Inventario con movimientos de stock
- ✅ Reportes exportables PDF y Excel
- ✅ Multi-rol: SUPER_ADMIN, ADMIN, ENCARGADO, VENDEDOR
- ✅ Auth con Google OAuth + Credentials
- ✅ Multitenancy (schema-per-tenant)

## Stack
Next.js 16 · React 19 · TailwindCSS · NextAuth v5 · Prisma · PostgreSQL

## Quick Start (5 pasos)
1. `git clone <repo> && cd sweet-store-manager`
2. `npm install`
3. `cp .env.example .env.local` → completar variables
4. `npx prisma migrate dev && npx prisma db seed`
5. `npm run dev` → abrir http://localhost:3000

## Usuarios de prueba (seed)
| Email | Password | Rol |
|-------|----------|-----|
| admin@demo.sweetstore.test | password123 | ADMIN |
| encargado@demo.sweetstore.test | password123 | ENCARGADO |
| vendedor@demo.sweetstore.test | password123 | VENDEDOR |

Ver [SETUP.md](./SETUP.md) para instrucciones detalladas.
```

---

### FASE 6 — Testing Manual en Máquina Limpia

```bash
# Simular experiencia del comprador desde cero
git clone <tu-repo> sweet-store-test
cd sweet-store-test
npm install
cp .env.example .env.local
# Completar .env.local con datos reales
npx prisma migrate dev
npx prisma db seed
npm run dev
```

#### Flujo de prueba por rol
```
ADMIN:
□ Login con Google (si está configurado)
□ Login con credenciales
□ Crear producto + categoría + segmento
□ Crear price list y asignar producto
□ Ver reporte de ventas (debe mostrar datos del seed)
□ Exportar reporte a PDF y Excel
□ Crear usuario VENDEDOR

VENDEDOR:
□ Login
□ Abrir POS
□ Buscar producto (por nombre y SKU)
□ Agregar al carrito
□ Completar venta
□ Verificar que el stock se redujo

ENCARGADO:
□ Login
□ Ver inventario
□ Hacer ajuste manual de stock
□ Ver movimientos de stock
```

---

### FASE 7 — Empaquetado y Publicación

#### Opción A: Repositorio privado de GitHub
```bash
# Crear repo privado en GitHub
git init
git add .
git commit -m "v1.0.0 — Sweet Store Manager UI Template"
git remote add origin https://github.com/tu-usuario/sweet-store-template
git push -u origin main

# En Gumroad: configurar acceso al repo privado después de la compra
```

#### Opción B: ZIP descargable
```bash
# Crear zip limpio (sin node_modules, .next, .env)
zip -r sweet-store-manager-v1.0.zip . \
  --exclude "node_modules/*" \
  --exclude ".next/*" \
  --exclude ".env" \
  --exclude ".env.local" \
  --exclude "*.log" \
  --exclude ".git/*"
```

#### Checklist final antes de publicar
- [ ] `npm run validate-template` pasa al 100%
- [ ] `npm run build` sin warnings en máquina limpia
- [ ] Seed corre en < 30 segundos
- [ ] First run funciona en < 10 minutos
- [ ] README tiene screenshot del dashboard
- [ ] `.env.example` completamente documentado
- [ ] Todos los archivos de documentación existen
- [ ] Precio configurado en Gumroad: $97

---

## Política de Actualizaciones

| Tipo | Para quién | Costo |
|------|-----------|-------|
| Parches de seguridad | Todos los compradores | Gratis |
| Actualizaciones v1.x → v1.x | Compradores de v1 | Gratis |
| Upgrade v1 → v2 | Compradores de v1 | $52 (diferencia) |
| Soporte por email | Con la compra | 30 días incluidos |

## Métricas de Éxito

| Métrica | Meta |
|---------|------|
| First run (git clone → npm run dev) | < 10 minutos |
| Tasa de reembolso | < 3% |
| Tickets de soporte por 10 ventas | < 1 |
| Rating promedio | > 4.5 / 5 |
| Ventas en primeros 30 días | 10 ventas → $970 |
