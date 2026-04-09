/**
 * Pull: Descarga cambios del servidor
 * Stub para Fase 2 — la lógica real se implementa en siguiente sprint
 */

export interface PullResult {
  count: number;
  items: any[];
}

/**
 * Descarga cambios del servidor para el tenant
 * @param tenantId - Tenant a sincronizar
 * @returns Cambios descargados
 */
export async function pullChanges(tenantId: string): Promise<PullResult> {
  try {
    console.log(`[PULL] Descargando cambios del servidor para tenant ${tenantId}`);

    // STUB: En siguiente sprint, aquí se fetch del servidor real
    // const response = await fetch('/api/sync/pull', {
    //   method: 'GET',
    //   headers: { 'X-Tenant-Id': tenantId }
    // })
    // const changes = await response.json()

    // Por ahora retornamos cambios vacíos
    console.log(`[PULL] ✓ 0 cambios descargados (stub)}`);

    return {
      count: 0,
      items: [],
    };
  } catch (error) {
    console.error(`[PULL] Error descargando cambios:`, error);
    throw error;
  }
}

/**
 * Aplica un cambio descargado al BD local
 * NOTA: La lógica de aplicación depende del tipo de entidad y acción
 */
export async function applyRemoteChange(
  tenantId: string,
  entity: string,
  entityId: string,
  action: string,
  payload: any
): Promise<boolean> {
  // STUB: Implementar según entidad
  console.log(
    `[PULL] Aplicando cambio remoto: ${entity}#${entityId} (${action})`
  );
  return true;
}
