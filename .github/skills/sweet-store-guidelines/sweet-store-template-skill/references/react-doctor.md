# React Doctor — Auditoría y Reparación Automática

Proceso completo de detección y corrección de problemas antes de empaquetar la plantilla.
**Meta:** Cero warnings en consola, cero errores de hidratación, cero anti-patrones de React 19 / Next.js 16.

---

## Ejecución del React Doctor

```bash
# Correr todo el React Doctor de una vez
npm run doctor

# Pasos individuales
npm run lint          # ESLint con react-hooks/exhaustive-deps
npm run type-check    # tsc --noEmit
npm run build         # next build (detecta errores de hidratación y SSR)
npm run find-logs     # Buscar console.log en producción
npm run find-any      # Buscar 'any' explícito en TypeScript
```

### Agregar scripts al `package.json`
```json
{
  "scripts": {
    "lint": "eslint . --max-warnings 0",
    "type-check": "tsc --noEmit",
    "find-logs": "grep -rn 'console\\.log' src/ --include='*.ts' --include='*.tsx' | grep -v '// ok'",
    "find-any": "grep -rn ': any' src/ --include='*.ts' --include='*.tsx'",
    "doctor": "npm run lint && npm run type-check && npm run find-logs && npm run find-any",
    "validate-template": "node scripts/validate-template.js"
  }
}
```

---

## Checklist Completo

### BLOQUE 1 — Componentes y Hooks React

#### ✅ 1. Rules of Hooks
```typescript
// ❌ MAL — hook dentro de condicional
function Component({ isAdmin }: { isAdmin: boolean }) {
  if (isAdmin) {
    const [data, setData] = useState([]) // VIOLA Rules of Hooks
  }
}

// ✅ BIEN
function Component({ isAdmin }: { isAdmin: boolean }) {
  const [data, setData] = useState([])
  if (!isAdmin) return null
  return <div>{/* ... */}</div>
}
```

#### ✅ 2. useEffect con dependencias correctas
```typescript
// ❌ MAL — sin dependencias, corre en cada render
useEffect(() => {
  fetchProducts()
})

// ❌ MAL — dependencia faltante (ESLint lo detecta)
useEffect(() => {
  fetchProduct(id)
}, []) // falta 'id'

// ✅ BIEN
useEffect(() => {
  fetchProduct(id)
}, [id])

// ✅ BIEN — si realmente solo al montar
useEffect(() => {
  initializePOS()
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, []) // justificado: solo al montar
```

#### ✅ 3. setState después de unmount
```typescript
// ❌ MAL — memory leak
useEffect(() => {
  fetchSales().then(data => setData(data)) // puede ejecutarse después del unmount
}, [])

// ✅ BIEN — con cleanup
useEffect(() => {
  let cancelled = false
  fetchSales().then(data => {
    if (!cancelled) setData(data)
  })
  return () => { cancelled = true }
}, [])

// ✅ MEJOR — usar React Query o SWR que manejan esto automáticamente
const { data } = useQuery({ queryKey: ['sales'], queryFn: fetchSales })
```

#### ✅ 4. Context Providers en el nivel correcto
```typescript
// ❌ MAL — TenantProvider dentro de componente que hace re-render frecuente
function ProductList() {
  const [filter, setFilter] = useState('')
  return (
    <TenantProvider> {/* Se re-crea en cada cambio de filter */}
      <Products filter={filter} />
    </TenantProvider>
  )
}

// ✅ BIEN — Providers en layout o en root
// app/layout.tsx
export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <TenantProvider>
          <AuthProvider>
            {children}
          </AuthProvider>
        </TenantProvider>
      </body>
    </html>
  )
}
```

#### ✅ 5. Suspense boundaries
```typescript
// ✅ En rutas que hacen data fetching
import { Suspense } from 'react'

export default function SalesPage() {
  return (
    <Suspense fallback={<SalesSkeleton />}>
      <SalesTable /> {/* Server Component con await */}
    </Suspense>
  )
}
```

---

### BLOQUE 2 — Next.js App Router

#### ✅ 6. 'use client' correcto
```typescript
// ❌ MAL — 'use client' en todo cuando no es necesario
'use client'
// Este componente no usa hooks ni eventos — no necesita 'use client'
export function ProductBadge({ name }: { name: string }) {
  return <span className="badge">{name}</span>
}

// ✅ BIEN — 'use client' solo donde hay interactividad
'use client'
export function AddToCartButton({ productId }: { productId: string }) {
  const [loading, setLoading] = useState(false)
  const handleClick = async () => {
    setLoading(true)
    await addToCart(productId)
    setLoading(false)
  }
  return <button onClick={handleClick}>{loading ? '...' : 'Agregar'}</button>
}
```

#### ✅ 7. Server Components no importan módulos de cliente
```typescript
// ❌ MAL — Server Component importa módulo con 'use client'
// app/products/page.tsx (Server Component)
import { useCart } from '@/hooks/useCart' // ← tiene 'use client' → ERROR

// ✅ BIEN — separar Server y Client Components
// app/products/page.tsx (Server Component)
import { ProductList } from '@/components/features/ProductList' // Server
import { CartButton } from '@/components/ui/CartButton'         // Client

export default async function ProductsPage() {
  const products = await getProducts()
  return (
    <div>
      <ProductList products={products} />
      <CartButton /> {/* Client Component aislado */}
    </div>
  )
}
```

#### ✅ 8. Validación con Zod en API Routes
```typescript
// ❌ MAL — sin validación
export async function POST(req: Request) {
  const body = await req.json()
  await createProduct(body) // body puede ser cualquier cosa
}

// ✅ BIEN
import { z } from 'zod'

const CreateProductSchema = z.object({
  sku: z.string().min(1).max(50),
  name: z.string().min(1).max(200),
  price: z.number().positive(),
  stock: z.number().int().min(0),
  categoryId: z.string().cuid().optional(),
})

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const data = CreateProductSchema.parse(body)
    const product = await createProduct(data)
    return Response.json(product, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ errors: error.errors }, { status: 400 })
    }
    return Response.json({ error: 'Error interno' }, { status: 500 })
  }
}
```

#### ✅ 9. Middleware de NextAuth protege rutas privadas
```typescript
// src/middleware.ts — verificar que cubre todos los paths privados
export const config = {
  matcher: [
    '/dashboard/:path*',
    '/pos/:path*',
    '/admin/:path*',
    '/api/products/:path*',
    '/api/sales/:path*',
    '/api/users/:path*',
    // Excluir explícitamente rutas públicas:
    // '/((?!login|register|api/auth|_next|favicon).*)' — alternativa con regex
  ]
}
```

#### ✅ 10. Server Actions con 'use server' y validación de rol
```typescript
// ❌ MAL — sin validación de rol
'use server'
export async function deleteProduct(id: string) {
  await prisma.product.delete({ where: { id } })
}

// ✅ BIEN
'use server'
import { auth } from '@/lib/auth'
import { hasRole } from '@/lib/permissions'

export async function deleteProduct(id: string) {
  const session = await auth()
  if (!session) throw new Error('No autenticado')
  if (!hasRole(session, ['ADMIN', 'SUPER_ADMIN'])) {
    throw new Error('Sin permisos')
  }

  const product = await prisma.product.findUnique({ where: { id } })
  if (!product) throw new Error('Producto no encontrado')

  await prisma.product.update({
    where: { id },
    data: { isActive: false } // soft delete
  })
}
```

---

### BLOQUE 3 — Prisma y Base de Datos

#### ✅ 11. PrismaClient como singleton
```typescript
// src/lib/prisma.ts — ÚNICA instancia en toda la app
import { PrismaClient } from '@prisma/client'

const globalForPrisma = global as unknown as { prisma: PrismaClient }

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development'
    ? ['query', 'warn', 'error']
    : ['error'],
})

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

// NUNCA hacer esto en otros archivos:
// const prisma = new PrismaClient() ← crea una nueva instancia por cada request
```

#### ✅ 12. Manejo de errores en todas las queries
```typescript
// ❌ MAL
export async function getProducts() {
  return prisma.product.findMany() // sin catch
}

// ✅ BIEN
import { Prisma } from '@prisma/client'

export async function getProducts() {
  try {
    return await prisma.product.findMany({ where: { isActive: true } })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      console.error('[DB] Error conocido:', error.code, error.message)
    }
    throw new Error('No se pudieron obtener los productos')
  }
}
```

#### ✅ 13. Transacciones de venta con prisma.$transaction()
```typescript
// ✅ BIEN — transacción atómica para venta + stock
export async function createSale(data: CreateSaleInput) {
  return prisma.$transaction(async (tx) => {
    // 1. Crear la venta
    const sale = await tx.sale.create({ data: { /* ... */ } })

    // 2. Crear sale items y actualizar stock
    for (const item of data.items) {
      await tx.saleItem.create({
        data: { saleId: sale.id, ...item }
      })

      // 3. Decrementar stock (con verificación de stock suficiente)
      const product = await tx.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } }
      })

      if (product.stock < 0) {
        throw new Error(`Stock insuficiente para ${product.name}`)
        // Prisma hace rollback automático del $transaction
      }

      // 4. Registrar movimiento de stock
      await tx.stockMovement.create({
        data: {
          productId: item.productId,
          type: 'SALE',
          quantity: -item.quantity,
          reference: sale.folio,
        }
      })
    }

    return sale
  })
}
```

#### ✅ 14. Evitar queries N+1
```typescript
// ❌ MAL — N+1: 1 query para ventas + N queries para cada vendedor
const sales = await prisma.sale.findMany()
for (const sale of sales) {
  const seller = await prisma.user.findUnique({ where: { id: sale.sellerId } })
  // ← N queries adicionales
}

// ✅ BIEN — 1 sola query con include
const sales = await prisma.sale.findMany({
  include: {
    seller: { select: { id: true, name: true, email: true } },
    items: {
      include: { product: { select: { id: true, name: true, sku: true } } }
    }
  }
})
```

#### ✅ 15. Migrations en orden sin conflictos
```bash
# Verificar estado de migrations
npx prisma migrate status

# Si hay conflictos, resolver en este orden:
# 1. Identificar la migration conflictiva
# 2. npx prisma migrate resolve --applied "migration_name"  (si ya se aplicó)
# 3. npx prisma migrate resolve --rolled-back "migration_name"  (si no se aplicó)

# NUNCA editar una migration ya aplicada en producción
# Siempre crear una nueva migration para corregir
```

---

## Detección Automática con ESLint

### `.eslintrc.json` recomendado
```json
{
  "extends": [
    "next/core-web-vitals",
    "next/typescript"
  ],
  "plugins": ["react-hooks"],
  "rules": {
    "react-hooks/rules-of-hooks": "error",
    "react-hooks/exhaustive-deps": "warn",
    "@typescript-eslint/no-explicit-any": "error",
    "no-console": ["warn", { "allow": ["warn", "error"] }],
    "@typescript-eslint/no-unused-vars": "error",
    "prefer-const": "error"
  }
}
```

---

## Script `scripts/validate-template.js`

```javascript
#!/usr/bin/env node
const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const checks = []
let hasErrors = false

function check(name, fn) {
  try {
    fn()
    console.log(`✅ ${name}`)
    checks.push({ name, passed: true })
  } catch (error) {
    console.error(`❌ ${name}: ${error.message}`)
    checks.push({ name, passed: false, error: error.message })
    hasErrors = true
  }
}

// 1. .env no existe en el repo
check('.env no está en el repo', () => {
  if (fs.existsSync('.env')) {
    throw new Error('.env encontrado — agregar a .gitignore y eliminar')
  }
})

// 2. .env.example existe y tiene contenido
check('.env.example existe y no está vacío', () => {
  const envExample = fs.readFileSync('.env.example', 'utf-8')
  const requiredVars = [
    'DATABASE_URL', 'NEXTAUTH_SECRET', 'NEXTAUTH_URL',
    'SUPER_ADMIN_EMAIL', 'SUPER_ADMIN_PASSWORD'
  ]
  for (const v of requiredVars) {
    if (!envExample.includes(v)) throw new Error(`Falta variable: ${v}`)
  }
})

// 3. TypeScript compila
check('TypeScript sin errores', () => {
  execSync('npx tsc --noEmit', { stdio: 'pipe' })
})

// 4. ESLint sin errores
check('ESLint sin errores', () => {
  execSync('npx eslint . --max-warnings 0', { stdio: 'pipe' })
})

// 5. No hay console.log en src/
check('Sin console.log en src/', () => {
  const result = execSync(
    "grep -rn 'console\\.log' src/ --include='*.ts' --include='*.tsx' | grep -v '// ok' || true",
    { encoding: 'utf-8' }
  )
  if (result.trim()) throw new Error(`console.log encontrado:\n${result}`)
})

// 6. No hay 'any' explícito
check('Sin "any" explícito en TypeScript', () => {
  const result = execSync(
    "grep -rn ': any' src/ --include='*.ts' --include='*.tsx' || true",
    { encoding: 'utf-8' }
  )
  if (result.trim()) throw new Error(`'any' encontrado:\n${result}`)
})

// 7. PrismaClient es singleton
check('PrismaClient es singleton', () => {
  const prismaLib = fs.readFileSync('src/lib/prisma.ts', 'utf-8')
  if (!prismaLib.includes('globalForPrisma')) {
    throw new Error('PrismaClient no usa patrón singleton')
  }
})

// Resumen
console.log('\n─────────────────────────────────')
console.log(`Resultado: ${checks.filter(c => c.passed).length}/${checks.length} checks pasaron`)
if (hasErrors) {
  console.error('❌ La plantilla NO está lista para empaquetar')
  process.exit(1)
} else {
  console.log('✅ Plantilla lista para empaquetar')
}
```
