import { prismaLocal } from "@/lib/prisma-local";
import { pushChanges } from "./push";
import { pullChanges } from "./pull";
import { resolveConflicts } from "./conflict";

/**
 * Motor de sincronización para offline-first
 * Orquesta: push de cambios pendientes → pull de cambios del servidor → resolución conflictos
 */

export interface SyncJob {
  tenantId: string;
  reason?: string;
  timestamp: Date;
}

export interface SyncResult {
  success: boolean;
  pushed: number;
  pulled: number;
  resolved: number;
  errors: string[];
  duration: number;
}

/**
 * Inicia un ciclo de sync completo para un tenant
 * @param tenantId - El tenant a sincronizar
 * @returns Resultado del sync
 */
export async function startSyncCycle(tenantId: string): Promise<SyncResult> {
  const startTime = Date.now();
  const errors: string[] = [];
  let pushedCount = 0;
  let pulledCount = 0;
  let resolvedCount = 0;

  try {
    console.log(`[SYNC] Iniciando ciclo de sync para tenant: ${tenantId}`);

    // 1. PUSH — Enviar cambios locales al servidor
    try {
      console.log(`[SYNC] Fase 1: Enviando cambios locales...`);
      const pushResult = await pushChanges(tenantId);
      pushedCount = pushResult.count;
      console.log(`[SYNC] ✓ ${pushedCount} cambios enviados`);
    } catch (error) {
      const msg = `Push failed: ${error instanceof Error ? error.message : String(error)}`;
      errors.push(msg);
      console.error(`[SYNC] ✗ ${msg}`);
    }

    // 2. PULL — Descargar cambios del servidor
    try {
      console.log(`[SYNC] Fase 2: Descargando cambios del servidor...`);
      const pullResult = await pullChanges(tenantId);
      pulledCount = pullResult.count;
      console.log(`[SYNC] ✓ ${pulledCount} cambios descargados`);
    } catch (error) {
      const msg = `Pull failed: ${error instanceof Error ? error.message : String(error)}`;
      errors.push(msg);
      console.error(`[SYNC] ✗ ${msg}`);
    }

    // 3. RESOLVE CONFLICTS — Aplicar estrategia de resolución
    try {
      console.log(`[SYNC] Fase 3: Resolviendo conflictos...`);
      const resolveResult = await resolveConflicts(tenantId);
      resolvedCount = resolveResult.count;
      console.log(`[SYNC] ✓ ${resolvedCount} conflictos resueltos`);
    } catch (error) {
      const msg = `Conflict resolution failed: ${error instanceof Error ? error.message : String(error)}`;
      errors.push(msg);
      console.error(`[SYNC] ✗ ${msg}`);
    }

    const duration = Date.now() - startTime;

    console.log(`[SYNC] Ciclo completado: ${pushedCount} push, ${pulledCount} pull, ${resolvedCount} resolved en ${duration}ms`);

    return {
      success: errors.length === 0,
      pushed: pushedCount,
      pulled: pulledCount,
      resolved: resolvedCount,
      errors,
      duration,
    };
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMsg = error instanceof Error ? error.message : String(error);
    errors.push(errorMsg);

    console.error(`[SYNC] Error crítico en sync cycle: ${errorMsg}`);

    return {
      success: false,
      pushed: pushedCount,
      pulled: pulledCount,
      resolved: resolvedCount,
      errors,
      duration,
    };
  }
}

/**
 * Inicia sync para múltiples tenants (util para background jobs)
 */
export async function syncAllTenants(): Promise<Map<string, SyncResult>> {
  const results = new Map<string, SyncResult>();

  try {
    const tenants = await prismaLocal.tenant.findMany({
      where: { deletedAt: null },
      select: { id: true, slug: true },
    });

    console.log(`[SYNC] Sincronizando ${tenants.length} tenants...`);

    for (const tenant of tenants) {
      const result = await startSyncCycle(tenant.id);
      results.set(tenant.id, result);
    }

    return results;
  } catch (error) {
    console.error(`[SYNC] Error sincronizando tenants:`, error);
    throw error;
  }
}
