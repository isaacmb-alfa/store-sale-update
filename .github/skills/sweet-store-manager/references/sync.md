# Sync Engine — Sweet Store Manager

Protocolo completo de sincronización offline → cloud. Leer cuando se trabaje en:
el sync engine, resolución de conflictos, el endpoint `/api/sync`, o errores de sincronización.

---

## Principios del Sync

1. **El cliente nunca pierde datos**: si el push falla, los datos quedan en `SyncQueue` y se reintentarán.
2. **Append-only para transacciones**: `Sale` y `StockMovement` nunca se sobrescriben.
3. **Last write wins para catálogo**: `Product`, `Category`, `Segment`, `PriceList` usan `updatedAt` para resolver conflictos.
4. **Idempotente**: el servidor debe poder recibir el mismo payload dos veces sin efectos secundarios.
5. **Trazable**: cada sync genera un `SyncLog` con métricas y errores.

---

## Flujo de Sync (1 vez al día)

```
Cliente                                    Servidor
  │                                           │
  ├─ 1. Recopilar sync_queue WHERE            │
  │      syncedAt IS NULL                     │
  │                                           │
  ├─ 2. POST /api/sync/push ────────────────► │
  │      { tenantId, items: [...] }           │
  │                                    ◄──────┤
  │      { accepted, conflicts, errors }      │
  │                                           │
  ├─ 3. Marcar como syncedAt = now()          │
  │      en registros aceptados               │
  │                                           │
  ├─ 4. GET /api/sync/pull ─────────────────► │
  │      { tenantId, since: lastSyncAt }      │
  │                                    ◄──────┤
  │      { changes: [...] }                   │
  │                                           │
  ├─ 5. Aplicar cambios del servidor          │
  │      en SQLite o PosgresSQL local                      │
  │                                           │
  └─ 6. Actualizar lastSyncAt local           │
```

---

## Endpoint: POST /api/sync/push

### Request

```typescript
interface SyncPushRequest {
  tenantId: string
  clientVersion: string        // versión del schema local
  items: SyncItem[]
}

interface SyncItem {
  id: string                   // ID del registro en cliente
  entity: string               // "Product" | "Sale" | "InventoryItem" | ...
  action: "create" | "update" | "delete"
  payload: Record<string, unknown>
  updatedAt: string            // ISO timestamp del cliente
}
```

### Response

```typescript
interface SyncPushResponse {
  accepted: string[]           // IDs procesados sin conflicto
  conflicts: ConflictResult[]  // IDs con conflicto y su resolución
  errors: SyncError[]          // IDs con error irrecuperable
}

interface ConflictResult {
  id: string
  resolution: "server_wins" | "client_wins"
  serverVersion: Record<string, unknown>
}

interface SyncError {
  id: string
  entity: string
  message: string
}
```

### Lógica del servidor

```typescript
// lib/sync/push.ts
export async function processSyncPush(req: SyncPushRequest) {
  // 1. Validar tenantId del JWT == req.tenantId
  // 2. SET LOCAL app.tenant_id para RLS
  // 3. Por cada item:
  
  for (const item of req.items) {
    if (isAppendOnly(item.entity)) {
      // Sale, StockMovement: siempre insertar, nunca actualizar
      await insertIfNotExists(item)
    } else {
      // Product, Category, etc.: comparar updatedAt
      const existing = await findById(item.entity, item.id)
      if (!existing || new Date(item.updatedAt) >= existing.updatedAt) {
        await upsert(item)  // client_wins
      } else {
        // server_wins: notificar al cliente
        conflicts.push({ id: item.id, resolution: "server_wins", serverVersion: existing })
      }
    }
  }
}

function isAppendOnly(entity: string): boolean {
  return ["Sale", "SaleItem", "StockMovement"].includes(entity)
}
```

---

## Endpoint: GET /api/sync/pull

### Request

```
GET /api/sync/pull?since=2024-01-15T02:00:00Z
Authorization: Bearer <jwt>
```

### Response

```typescript
interface SyncPullResponse {
  changes: PullItem[]
  serverTime: string           // timestamp del servidor para próximo pull
}

interface PullItem {
  entity: string
  action: "create" | "update" | "delete"
  payload: Record<string, unknown>
  updatedAt: string
}
```

### Lógica del servidor

```typescript
// Solo devolver registros del tenant que hayan cambiado desde `since`
// El deletedAt != null se traduce como action: "delete" en el pull
const changes = await prisma.product.findMany({
  where: {
    tenantId: ctx.tenantId,
    updatedAt: { gt: new Date(since) }
  }
})
```

---

## Cliente: Sync Engine

```typescript
// lib/sync/engine.ts
export class SyncEngine {
  private isRunning = false

  async runSync(): Promise<SyncResult> {
    if (this.isRunning) return { skipped: true }
    this.isRunning = true

    try {
      const log = await this.startLog()
      
      // 1. Push
      const pending = await localDb.syncQueue.findMany({
        where: { syncedAt: null },
        orderBy: { createdAt: 'asc' }
      })
      
      if (pending.length > 0) {
        const pushResult = await this.push(pending)
        await this.markAsSynced(pushResult.accepted)
        await this.handleConflicts(pushResult.conflicts)
        log.pushed = pushResult.accepted.length
        log.conflicts = pushResult.conflicts.length
      }

      // 2. Pull
      const since = await this.getLastSyncAt()
      const pullResult = await this.pull(since)
      await this.applyChanges(pullResult.changes)
      log.pulled = pullResult.changes.length

      // 3. Actualizar lastSyncAt
      await this.updateLastSyncAt(pullResult.serverTime)
      await this.completeLog(log, 'success')

      return { success: true, ...log }

    } catch (error) {
      await this.completeLog(log, 'failed', error)
      throw error
    } finally {
      this.isRunning = false
    }
  }
}
```

---

## Registro en SyncQueue (cliente)

Cada servicio local llama a esto después de escribir en SQLite o PosgresSQL:

```typescript
// services/local/base.ts
export async function enqueue(
  entity: string,
  entityId: string,
  action: "create" | "update" | "delete",
  payload: unknown
) {
  await localDb.syncQueue.create({
    data: {
      entity,
      entityId,
      action,
      payload: payload as Prisma.InputJsonValue,
    }
  })
}
```

---

## Retry Logic

- Máximo 5 reintentos por item fallido.
- Backoff: 1h, 2h, 4h, 8h, 16h (no aplica en ventana de 24h estricta).
- Después de 5 intentos fallidos: marcar como `error` permanente y notificar al admin del tenant.
- Items con `error` permanente no bloquean el sync de los demás.

---

## Manejo de conflictos de stock

```
Escenario: Vendedor A y Vendedor B offline venden el mismo producto.
Stock real: 3 unidades.
A vende 2, B vende 2. Ambos locales quedan en stock = 1.

Al hacer sync:
1. A sube primero → servidor aplica: stock = 1, StockMovement(-2) creado.
2. B sube → servidor aplica: stock = -1, StockMovement(-2) creado.
3. Sync receiver detecta stock < 0.
4. Servidor registra conflicto en SyncLog con detalles.
5. Pull devuelve stock real al cliente B: stock = -1.
6. App muestra alerta al ENCARGADO para ajuste manual.
```

**Regla**: el servidor nunca rechaza una venta ya realizada. Solo notifica el desajuste para corrección manual.

---

## Configuración del Background Job

```typescript
// app/api/sync/route.ts (Next.js Route Handler)
// Se llama desde un cron de Vercel o desde el cliente al iniciar la app

export async function POST(req: Request) {
  const session = await auth()
  if (!session) return new Response('Unauthorized', { status: 401 })
  
  const engine = new SyncEngine(session.user.tenantId)
  const result = await engine.runSync()
  
  return Response.json(result)
}
```

En `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/sync/run",
      "schedule": "0 2 * * *"
    }
  ]
}
```

El cliente también puede disparar el sync manualmente desde el dashboard (para ADMIN/ENCARGADO).
