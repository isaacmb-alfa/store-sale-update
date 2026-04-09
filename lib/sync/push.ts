import { prismaLocal } from "@/lib/prisma-local";

/**
 * Push: Envía cambios locales al servidor
 * Stub para Fase 2 — la lógica real se implementa en siguiente sprint
 */

export interface PushResult {
  count: number;
  items: any[];
}

/**
 * Envía cambios locales (SyncQueue) al servidor
 * @param tenantId - Tenant a sincronizar
 * @returns Cantidad de cambios enviados
 */
export async function pushChanges(tenantId: string): Promise<PushResult> {
  try {
    // Obtener todos los cambios pendientes para este tenant
    const pendingChanges = await prismaLocal.syncQueue.findMany({
      where: {
        tenantId,
        syncedAt: null,
        error: null,
      },
      orderBy: { createdAt: "asc" },
      take: 100, // Procesar en lotes de 100
    });

    console.log(`[PUSH] Encontrados ${pendingChanges.length} cambios pendientes para tenant ${tenantId}`);

    if (pendingChanges.length === 0) {
      return { count: 0, items: [] };
    }

    // STUB: En siguiente sprint, aquí se envía a servidor real
    // Por ahora, solo marcamos como sincronizados localmente
    // const response = await fetch('/api/sync/push', {
    //   method: 'POST',
    //   body: JSON.stringify({ tenantId, changes: pendingChanges })
    // })

    // Simulación: marcar como sincronizados después de "enviar"
    for (const change of pendingChanges) {
      await prismaLocal.syncQueue.update({
        where: { id: change.id },
        data: {
          syncedAt: new Date(),
        },
      });
    }

    console.log(`[PUSH] ✓ ${pendingChanges.length} cambios marcados como sincronizados`);

    return {
      count: pendingChanges.length,
      items: pendingChanges,
    };
  } catch (error) {
    console.error(`[PUSH] Error enviando cambios:`, error);
    throw error;
  }
}

/**
 * Marca un cambio como fallido
 */
export async function markSyncError(
  syncQueueId: string,
  error: string
): Promise<void> {
  await prismaLocal.syncQueue.update({
    where: { id: syncQueueId },
    data: {
      error,
    },
  });
}
