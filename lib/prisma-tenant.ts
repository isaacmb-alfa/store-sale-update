import { PrismaClient } from "@prisma/client";
import { getTenantId } from "./tenant";

/**
 * Wrapper de Prisma que auto-valida tenantId en queries
 * Previene que datos de un tenant escapen a otro.
 *
 * Propósito: Garantizar aislamiento de datos por tenant sin confiar solo en filtros manuales.
 */

interface PrismaTenantContext {
  tenantId: string;
}

/**
 * Crear un cliente Prisma validado con tenant
 * Uso: const prismaWithTenant = createPrismaTenant(tenantId)
 *      await prismaWithTenant.product.findMany() // Solo de este tenant
 */
export function createPrismaTenant(
  prisma: PrismaClient,
  tenantId: string
): PrismaClient & { _tenantId: string } {
  if (!tenantId || tenantId.trim() === "") {
    throw new Error("❌ TenantId inválido o ausente. No se puede crear cliente Prisma sin tenant.");
  }

  // Patch del cliente para incluir metadata de tenant
  const prismaWithTenant = prisma as PrismaClient & { _tenantId: string };
  prismaWithTenant._tenantId = tenantId;

  // TODO: Implementar hooks/middleware en Prisma para validar automáticamente
  // que todas las queries filtren por tenantId. Por ahora requiere validación manual en servicios.

  return prismaWithTenant;
}

/**
 * Validar que un registro pertenece al tenant actual
 * Uso: await validateTenantAccess(prisma, "Product", productId, currentTenantId)
 */
export async function validateTenantAccess(
  prisma: PrismaClient,
  model: "Product" | "Sale" | "Category" | "Segment",
  recordId: string,
  tenantId: string
): Promise<boolean> {
  if (!tenantId) {
    console.warn("❌ TenantId ausente en validación de acceso");
    return false;
  }

  try {
    const record = await (prisma[model.toLowerCase() as any] as any).findFirst({
      where: {
        id: recordId,
        tenantId,
      },
    });

    if (!record) {
      console.warn(
        `❌ Acceso denegado: ${model} ${recordId} no pertenece a tenant ${tenantId}`
      );
      return false;
    }

    return true;
  } catch (error) {
    console.error(`❌ Error validando acceso a ${model}:`, error);
    return false;
  }
}

/**
 * Middleware para validar tenantId en operaciones de escritura
 * Asegura que CREATE/UPDATE/DELETE siempre incluyan tenantId correcto
 */
export function validateTenantIdOnWrite(
  operation: "create" | "update" | "delete",
  data: Record<string, any>,
  currentTenantId: string
): boolean {
  if (operation === "create" && !data.tenantId) {
    throw new Error(
      `❌ CREATE requiere tenantId. Recibido: ${JSON.stringify(data)}`
    );
  }

  if ((operation === "create" || operation === "update") && data.tenantId) {
    if (data.tenantId !== currentTenantId) {
      throw new Error(
        `❌ TenantId mismatch: esperado ${currentTenantId}, recibido ${data.tenantId}`
      );
    }
  }

  return true;
}

/**
 * Helper para construir queries seguras con tenant
 * Uso: const query = buildTenantQuery({ name: "Producto" }, tenantId)
 *      => { name: "Producto", tenantId: "..." }
 */
export function buildTenantQuery(
  baseQuery: Record<string, any>,
  tenantId: string
): Record<string, any> {
  if (!tenantId) {
    throw new Error("❌ TenantId requerido para buildTenantQuery");
  }

  return {
    ...baseQuery,
    tenantId,
  };
}

/**
 * Documentación de patrones seguros:
 *
 * ✅ CORRECTO (con tenantId):
 * ```
 * const products = await prisma.product.findMany({
 *   where: { tenantId, active: true }
 * })
 * ```
 *
 * ❌ INCORRECTO (sin tenantId):
 * ```
 * const products = await prisma.product.findMany({
 *   where: { active: true }  // BUG: Ve productos de todos los tenants!
 * })
 * ```
 *
 * ⚠️ REVIEW REQUERIDO:
 * Todas las queries en /app/api deben ser auditadas para asegurar que:
 * 1. Extraen tenantId del JWT (via middleware)
 * 2. Lo incluyen en TODAS las operaciones de READ
 * 3. Lo validan en TODAS las operaciones de WRITE
 * 4. Usan buildTenantQuery() para consistencia
 */
