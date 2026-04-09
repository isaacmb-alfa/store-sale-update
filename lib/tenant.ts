import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { redirect } from "next/navigation";

/**
 * Extrae el tenantId del JWT de la sesión actual
 * @throws Error si no hay sesión o falta tenantId
 */
export async function getTenantId(): Promise<string> {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    throw new Error("No authenticated session found");
  }

  // @ts-ignore - tenantId se agrega en JWT callback
  const tenantId = session.user.tenantId;

  if (!tenantId) {
    throw new Error("User does not have a tenantId assigned");
  }

  return tenantId;
}

/**
 * Alias para getTenantId (más legible en algunos contextos)
 */
export async function getCurrentTenant(): Promise<{
  id: string;
}> {
  const tenantId = await getTenantId();
  return { id: tenantId };
}

/**
 * Valida que el usuario tiene acceso al tenant especificado
 * @param requestedTenantId - El tenantId que el usuario intenta acceder
 * @throws Error si el usuario no tiene acceso
 */
export async function validateTenantAccess(
  requestedTenantId: string
): Promise<boolean> {
  const userTenantId = await getTenantId();

  if (userTenantId !== requestedTenantId) {
    throw new Error(
      `Access denied: user tenant ${userTenantId} cannot access tenant ${requestedTenantId}`
    );
  }

  return true;
}

/**
 * Verifica si el usuario es SUPER_ADMIN (acceso global)
 */
export async function isSuperAdmin(): Promise<boolean> {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    return false;
  }

  // @ts-ignore
  return session.user.role === "SUPER_ADMIN";
}

/**
 * Obtiene toda la información de contexto de tenant y usuario
 */
export async function getTenantContext() {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    throw new Error("No authenticated session found");
  }

  return {
    session,
    // @ts-ignore
    tenantId: session.user.tenantId as string,
    // @ts-ignore
    userId: session.user.id as string,
    // @ts-ignore
    role: session.user.role as string,
    // @ts-ignore
    email: session.user.email as string,
  };
}
