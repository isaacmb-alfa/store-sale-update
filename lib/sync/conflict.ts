import { prismaLocal } from "@/lib/prisma-local";

/**
 * Conflict Resolution: Estrategia "last-write-wins" basada en updatedAt
 * Excepción: Sale y StockMovement son append-only
 */

export interface ConflictResult {
  count: number;
  resolved: Array<{ entity: string; id: string; strategy: string }>;
}

/**
 * Resuelve conflictos de sincronización
 * Estrategia base: último cambio gana (comparar updatedAt)
 * Excepción: Sales y StockMovements son append-only
 * @param tenantId - Tenant a resolver conflictos
 */
export async function resolveConflicts(
  tenantId: string
): Promise<ConflictResult> {
  const resolved: ConflictResult["resolved"] = [];

  try {
    console.log(
      `[CONFLICT] Resolviendo conflictos para tenant ${tenantId} (estrategia: last-write-wins)`
    );

    // STUB: En siguiente sprint, aquí se comparan timestamps locales vs remotos
    // y se aplica la estrategia según el tipo de entidad

    // Ejemplo de lógica que vendría:
    // const products = await prismaLocal.product.findMany({ where: { tenantId } })
    // for (const product of products) {
    //   const remote = await fetch(`/api/products/${product.id}`)
    //   if (remote.updatedAt > product.updatedAt) {
    //     // Servidor gana — aplicar cambios remotos
    //   } else {
    //     // Local gana — servidor adopta cambios locales
    //   }
    // }

    console.log(
      `[CONFLICT] ✓ ${resolved.length} conflictos resueltos`
    );

    return {
      count: resolved.length,
      resolved,
    };
  } catch (error) {
    console.error(`[CONFLICT] Error resolviendo conflictos:`, error);
    throw error;
  }
}

/**
 * Resuelve conflicto específico usando estrategia last-write-wins
 * @param localUpdatedAt - Timestamp local
 * @param remoteUpdatedAt - Timestamp remoto
 * @returns "local" si local gana, "remote" si remoto gana
 */
export function lastWriteWins(
  localUpdatedAt: Date,
  remoteUpdatedAt: Date
): "local" | "remote" {
  return localUpdatedAt.getTime() > remoteUpdatedAt.getTime()
    ? "local"
    : "remote";
}

/**
 * Verifica si una entidad es append-only (nunca se resuelven conflictos)
 */
export function isAppendOnly(entity: string): boolean {
  const appendOnlyEntities = ["Sale", "StockMovement"];
  return appendOnlyEntities.includes(entity);
}

/**
 * Aplica estrategia de resolución según tipo de entidad
 */
export async function applyConflictResolution(
  tenantId: string,
  entity: string,
  entityId: string,
  localData: any,
  remoteData: any
): Promise<any> {
  if (isAppendOnly(entity)) {
    // Append-only: nunca sobreescribir, ambos registros coexisten
    console.log(
      `[CONFLICT] ${entity} es append-only — ambos registros coexisten`
    );
    return localData;
  }

  // Last-write-wins para otras entidades
  const winner = lastWriteWins(
    new Date(localData.updatedAt),
    new Date(remoteData.updatedAt)
  );

  console.log(
    `[CONFLICT] ${entity}#${entityId}: ${winner} wins (local: ${localData.updatedAt}, remote: ${remoteData.updatedAt})`
  );

  return winner === "local" ? localData : remoteData;
}
