# Roles y Permisos — Sweet Store Manager

Matrix de permisos por módulo y rol. Leer cuando se trabaje en: 
middleware de auth, guards de rutas, lógica de negocio con restricciones por rol, 
o cuando se agregue un nuevo módulo al sistema.

---

## Roles definidos

| Rol | Scope | Descripción |
|-----|-------|-------------|
| `SUPER_ADMIN` | Global | Acceso a todos los tenants. Gestión de la plataforma. |
| `ADMIN` | Tenant | Control total de su tienda. Configura usuarios y sistema. |
| `ENCARGADO` | Tenant | Operaciones diarias. Sin acceso a configuración crítica. |
| `VENDEDOR` | Tenant | Solo POS. No ve configuración ni reportes avanzados. |

---

## Matrix de Permisos

### Módulo: Productos

| Acción | SUPER_ADMIN | ADMIN | ENCARGADO | VENDEDOR |
|--------|------------|-------|-----------|---------|
| Ver listado | ✅ | ✅ | ✅ | ✅ (solo activos) |
| Crear producto | ✅ | ✅ | ✅ | ❌ |
| Editar producto | ✅ | ✅ | ✅ | ❌ |
| Eliminar (soft) | ✅ | ✅ | ❌ | ❌ |
| Gestionar precios base | ✅ | ✅ | ✅ | ❌ |

### Módulo: Listas de Precio

| Acción | SUPER_ADMIN | ADMIN | ENCARGADO | VENDEDOR |
|--------|------------|-------|-----------|---------|
| Ver listas | ✅ | ✅ | ✅ | ❌ |
| Crear/editar lista | ✅ | ✅ | ❌ | ❌ |
| Asignar precios | ✅ | ✅ | ✅ | ❌ |

### Módulo: Inventario

| Acción | SUPER_ADMIN | ADMIN | ENCARGADO | VENDEDOR |
|--------|------------|-------|-----------|---------|
| Ver stock actual | ✅ | ✅ | ✅ | ✅ |
| Ver movimientos | ✅ | ✅ | ✅ | ❌ |
| Ajuste manual | ✅ | ✅ | ✅ | ❌ |
| Ingreso de compra | ✅ | ✅ | ✅ | ❌ |

### Módulo: Ventas / POS

| Acción | SUPER_ADMIN | ADMIN | ENCARGADO | VENDEDOR |
|--------|------------|-------|-----------|---------|
| Crear venta | ✅ | ✅ | ✅ | ✅ |
| Ver sus ventas | ✅ | ✅ | ✅ | ✅ |
| Ver todas las ventas | ✅ | ✅ | ✅ | ❌ |
| Cancelar venta propia | ✅ | ✅ | ✅ | ✅ (mismo día) |
| Cancelar venta ajena | ✅ | ✅ | ✅ | ❌ |

### Módulo: Reportes

| Acción | SUPER_ADMIN | ADMIN | ENCARGADO | VENDEDOR |
|--------|------------|-------|-----------|---------|
| Reporte ventas (propias) | ✅ | ✅ | ✅ | ✅ |
| Reporte ventas (global) | ✅ | ✅ | ✅ | ❌ |
| Reporte inventario | ✅ | ✅ | ✅ | ❌ |
| Exportar PDF/Excel | ✅ | ✅ | ✅ | ❌ |

### Módulo: Usuarios

| Acción | SUPER_ADMIN | ADMIN | ENCARGADO | VENDEDOR |
|--------|------------|-------|-----------|---------|
| Ver usuarios del tenant | ✅ | ✅ | ❌ | ❌ |
| Crear usuario | ✅ | ✅ | ❌ | ❌ |
| Editar usuario | ✅ | ✅ | ❌ | ❌ |
| Cambiar rol | ✅ | ✅ (≤ADMIN) | ❌ | ❌ |
| Desactivar usuario | ✅ | ✅ | ❌ | ❌ |

### Módulo: Configuración del Tenant

| Acción | SUPER_ADMIN | ADMIN | ENCARGADO | VENDEDOR |
|--------|------------|-------|-----------|---------|
| Ver config | ✅ | ✅ | ❌ | ❌ |
| Editar config (nombre, sync) | ✅ | ✅ | ❌ | ❌ |
| Cambiar plan | ✅ | ❌ | ❌ | ❌ |

### Módulo: Sync Dashboard

| Acción | SUPER_ADMIN | ADMIN | ENCARGADO | VENDEDOR |
|--------|------------|-------|-----------|---------|
| Ver historial de sync | ✅ | ✅ | ❌ | ❌ |
| Forzar sync manual | ✅ | ✅ | ❌ | ❌ |
| Ver errores de sync | ✅ | ✅ | ❌ | ❌ |

### Módulo: Multi-Tenant (SUPER_ADMIN exclusivo)

| Acción | SUPER_ADMIN |
|--------|------------|
| Ver todos los tenants | ✅ |
| Crear tenant | ✅ |
| Desactivar tenant | ✅ |
| Impersonar tenant (soporte) | ✅ |
| Ver SyncLogs globales | ✅ |

---

## Implementación en Next.js

### JWT payload

```typescript
// El token debe incluir:
interface SessionUser {
  id: string
  email: string
  name: string
  role: Role
  tenantId: string | null   // null solo para SUPER_ADMIN
}
```

### Middleware de resolución

```typescript
// middleware.ts
export async function middleware(req: NextRequest) {
  const session = await auth(req)
  if (!session) return redirectToLogin(req)

  // Inyectar tenantId en headers para uso en route handlers
  const requestHeaders = new Headers(req.headers)
  requestHeaders.set('x-tenant-id', session.user.tenantId ?? '')
  requestHeaders.set('x-user-role', session.user.role)

  return NextResponse.next({ headers: requestHeaders })
}
```

### Guard helper

```typescript
// lib/auth.ts
export function requireRole(
  userRole: Role,
  minimumRole: Role
): void {
  const hierarchy: Role[] = ['VENDEDOR', 'ENCARGADO', 'ADMIN', 'SUPER_ADMIN']
  if (hierarchy.indexOf(userRole) < hierarchy.indexOf(minimumRole)) {
    throw new Error('Insufficient permissions')
  }
}

// Uso en route handler:
requireRole(session.user.role, 'ADMIN')
```

### Server action guard

```typescript
// En server actions, siempre validar rol antes de ejecutar:
export async function deleteProduct(id: string) {
  const session = await auth()
  requireRole(session.user.role, 'ADMIN')
  // ... lógica de eliminación
}
```

---

## Reglas especiales

1. **SUPER_ADMIN no tiene `tenantId`** en su token. Para operaciones que requieren tenant, debe pasar `tenantId` explícito en el request (impersonación).
2. **Un ADMIN no puede crear otro ADMIN** — solo SUPER_ADMIN puede asignar el rol ADMIN.
3. **VENDEDOR solo ve productos activos** — `deletedAt IS NULL AND isActive = true`.
4. **Cancelación de ventas**: VENDEDOR puede cancelar solo ventas del mismo día y solo las propias.
5. **Cambio de plan**: solo SUPER_ADMIN — para evitar que un ADMIN se auto-escale.
