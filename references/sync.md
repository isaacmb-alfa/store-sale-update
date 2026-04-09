# Sweet Store Manager — Estrategia de Sincronización Offline-First

## Visión General

El sistema implementa un modelo **local-first** donde:
1. **Escrituras** van a BD local primero (sin esperar servidor)
2. **Sincronización** ocurre cada 4 horas en background
3. **Conflictos** se resuelven automáticamente usando "last-write-wins"
4. **Append-only** para transacciones críticas (Sales, StockMovements)

---

## Arquitectura

### Flujo de Escritura Local

```
[Usuario escribe] 
    ↓
[Valida en cliente] 
    ↓
[Escribe en BD local] 
    ↓
[Agrega a SyncQueue] 
    ↓
[UI actualiza inmediatamente]
```

### Flujo de Sincronización (cada 4h)

```
[Sync Job triggered]
    ↓
[PUSH: Enviar cambios locales pendientes]
    ↓
[PULL: Descargar cambios del servidor]
    ↓
[RESOLVE: Aplicar estrategia de conflictos]
    ↓
[Actualizar synced_at en registros]
    ↓
[Reportar resultado]
```

---

## Tabla SyncQueue

Registra cambios pendientes de sincronización:

```prisma
model SyncQueue {
  id          String    @id @default(cuid())
  tenantId    String    // Tenant que origina el cambio
  entity      String    // "Product" | "Sale" | "Inventory" etc
  entityId    String    // ID del registro que cambió
  action      String    // "create" | "update" | "delete"
  payload     Json      // Datos completos del cambio
  createdAt   DateTime  // Cuándo se generó
  syncedAt    DateTime? // Cuándo se sincronizó (null = pendiente)
  error       String?   // Si hay error, se registra aquí
}
```

**Ciclo de vida de un registro en SyncQueue:**

```
CREADO (syncedAt=null, error=null)
    ↓
    PUSH: Enviar al servidor
    ↓
    SINCRONIZADO (syncedAt=now(), error=null)
    
    ✗ Si hay error:
    FALLIDO (syncedAt=null, error="descripción")
```

---

## Campos Obligatorios en Todos los Modelos

Para que el sync funcione correctamente:

```prisma
model Product {
  id        String    @id @default(cuid())  // SIEMPRE cuid() — generables offline
  tenantId  String    // SIEMPRE — aislamiento multi-tenant
  updatedAt DateTime  @updatedAt             // AUTO — para last-write-wins
  deletedAt DateTime? // SOFT DELETE — auditoría y sync
  // ... otros campos
}
```

**Por qué estos campos:**
- `id: cuid()` — se puede generar en cliente sin coordinación central
- `tenantId` — aisla datos por tenant, esencial para multi-tenancy
- `updatedAt` — resuelve conflictos: último cambio gana
- `deletedAt` — soft delete permite que sync sincronice eliminaciones (importante)

---

## Resolución de Conflictos

### Estrategia Base: Last-Write-Wins

**Definición**: Cuando hay divergencia entre datos locales y remotos, gana el que tiene `updatedAt` más reciente.

**Ejemplo:**
```
Local:  Product#123 { costPrice: 10, updatedAt: 2026-04-08 14:00 }
Remote: Product#123 { costPrice: 12, updatedAt: 2026-04-08 14:15 }

→ RESULTADO: Remote gana (14:15 > 14:00)
  costPrice = 12 en local
```

### Excepción: Append-Only Entities

Algunas entidades **nunca** se sobreescriben, solo se agregan registros nuevos.

**Entidades Append-Only:**
- `Sale` — representan transacciones históricas, no editables
- `StockMovement` — registro de cambios de stock, solo agregar

**Por qué:**
- Sales: Una venta NO se puede "deshacer" con sobreescritura, debe crear una devolución/ajuste
- StockMovements: El historial de movimientos es auditable, no editable

**Conflicto en Sale:**
```
Local:  Sale#456 creada el 14:00
Remote: Sale#456 creada el 14:10

→ RESULTADO: Ambas coexisten (append-only)
  Se reporta como duplicado potencial para revisión manual
```

---

## Implementación del Sync Engine

### 1. Push — Enviar Cambios Locales

**Pseudocódigo:**
```typescript
async function pushChanges(tenantId) {
  // 1. Obtener SyncQueue pendiente
  const pending = await SyncQueue.find({ 
    syncedAt: null, 
    error: null 
  })
  
  // 2. Enviar al servidor (en lotes de 100)
  const response = await fetch('/api/sync/push', {
    body: JSON.stringify({ tenantId, changes: pending })
  })
  
  // 3. Marcar como sincronizados
  for (change of pending) {
    await SyncQueue.update(change.id, { syncedAt: now() })
  }
}
```

**Manejo de Errores:**
- Si el servidor rechaza un cambio: registrar en `error` de SyncQueue
- Reintentar en próximo ciclo de sync

### 2. Pull — Descargar Cambios del Servidor

**Pseudocódigo:**
```typescript
async function pullChanges(tenantId) {
  // 1. Obtener cambios remotos desde último sync
  const changes = await fetch('/api/sync/pull?tenantId=...', {
    headers: { 'X-Tenant-Id': tenantId }
  })
  
  // 2. Aplicar cada cambio localmente
  for (change of changes) {
    await applyRemoteChange(change)
  }
}
```

### 3. Resolve — Aplicar Estrategia de Conflictos

**Pseudocódigo:**
```typescript
async function resolveConflicts(tenantId) {
  // 1. Comparar timestamps de registros locales vs remotos
  for (entity in [Product, Sale, ...]) {
    const local = await entity.find({ tenantId })
    const remotes = await fetch(`/api/${entity}s?tenantId=...`)
    
    // 2. Aplicar estrategia según tipo
    for (const localRecord of local) {
      const remote = remotes.find(r => r.id === localRecord.id)
      if (remote) {
        if (isAppendOnly(entity)) {
          // No hacer nada — ambos existen
        } else {
          // Last-write-wins
          const winner = lastWriteWins(local.updatedAt, remote.updatedAt)
          if (winner === 'remote') {
            await applyRemoteData(localRecord, remote)
          }
        }
      }
    }
  }
}
```

---

## Configuración del Sync

### Intervalo de Sincronización

Variable de entorno: `SYNC_INTERVAL_HOURS`

```bash
# .env
SYNC_INTERVAL_HOURS=4  # Sync cada 4 horas
```

**Recomendaciones:**
- **Desarrollo:** 10-15 minutos (testing rápido)
- **Producción:** 4-8 horas (balance entre actualización y carga)
- **Casos especiales:** Configurable por tenant en Plan Manager (future)

### Logging

El sync engine registra en console:

```
[SYNC] Iniciando ciclo de sync para tenant: tenant-123
[SYNC] Fase 1: Enviando cambios locales...
[PUSH] Encontrados 5 cambios pendientes
[PUSH] ✓ 5 cambios marcados como sincronizados
[SYNC] Fase 2: Descargando cambios del servidor...
[PULL] ✓ 3 cambios descargados
[SYNC] Fase 3: Resolviendo conflictos...
[CONFLICT] last-write-wins para Product#123: remote wins
[SYNC] Ciclo completado: 5 push, 3 pull, 1 resolved en 234ms
```

---

## Edge Cases y Manejo de Errores

### Caso 1: Servidor No Disponible

**Ocurre:** PUSH falla porque servidor está down

**Acción:**
- SyncQueue se mantiene con `syncedAt=null`
- Dato local sigue funcionando (offline-first)
- Próximo ciclo de sync reintenta

### Caso 2: Dato Eliminado Localmente

**Ocurre:** Usuario borra Product localmente, pero servidor tiene cambios recientes

**Acción:**
- Soft delete: `deletedAt = now()`
- SyncQueue registra: `{ action: "delete", payload: { id, deletedAt } }`
- PULL puede traer cambios remotos del registro
- Resolver: PULL usa deletedAt local, ignore remoto si es anterior

### Caso 3: Conflicto de Precios

**Escenario:**
```
Local:  Product#123 { price: 100, updatedAt: 10:00 }
Remote: Product#123 { price: 120, updatedAt: 10:30 }
```

**Resolución:**
- Last-write-wins: Remote gana (10:30 > 10:00)
- Local se actualiza a price = 120
- Log: "Product#123: price conflict resolved (remote won)"

### Caso 4: Sale Duplicada

**Escenario:**
```
Local:  Sale#456 creada por usuario, id=xyz123
Remote: Sale#456 creada por otro usuario, id=abc789
```

**Resolución:**
- Append-only: Ambas coexisten (son registros diferentes por ID)
- No se considera conflicto
- Log: "Ambos registros de venta coexisten — revisar

 si es intención"

---

## Status de Implementación

| Componente | Status | Sprint |
|---------|--------|--------|
| SyncQueue model | ✅ Done | 1 |
| engine.ts (orquestador) | ✅ Done | 1 |
| push.ts (stub) | ✅ Done | 1 |
| pull.ts (stub) | ✅ Done | 1 |
| conflict.ts (estrategia) | ✅ Done | 1 |
| /api/sync endpoint | ✅ Done | 1 |
| Implementación real push | ⏳ Pending | 2 |
| Implementación real pull | ⏳ Pending | 2 |
| Background job scheduler (cron) | ⏳ Pending | 3 |
| Audit log de syncs | ⏳ Pending | 3 |
| Dashboard de sync status | ⏳ Pending | 3 |

---

## Debugging

### Ver SyncQueue Pendiente

```bash
psql -U postgres -d sweetstore_local -c \
  "SELECT id, entity, action, syncedAt, error FROM sync_queue WHERE syncedAt IS NULL LIMIT 10;"
```

### Ver Errores de Sync

```bash
psql -U postgres -d sweetstore_local -c \
  "SELECT id, entity, error FROM sync_queue WHERE error IS NOT NULL;"
```

### Limpiar Errores

```bash
psql -U postgres -d sweetstore_local -c \
  "UPDATE sync_queue SET error = null, syncedAt = null WHERE error IS NOT NULL;"
```

---

## Referencias

- [Offline-First Architecture](https://offlinefirst.org/)
- [CRDT (Conflict-free Replicated Data Types)](https://crdt.tech/)
- [Last-Write-Wins Clock](https://en.wikipedia.org/wiki/Vector_clock#:~:text=last-write-wins)
