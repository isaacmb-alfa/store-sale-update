import { NextRequest, NextResponse } from "next/server";
import { startSyncCycle } from "@/lib/sync/engine";

/**
 * POST /api/sync
 * Inicia un ciclo de sincronización para el tenant del usuario
 */
export async function POST(request: NextRequest) {
  try {
    // Validar autenticación
    const tenantId = request.headers.get("x-tenant-id");

    if (!tenantId) {
      return NextResponse.json(
        { error: "Missing tenant context (x-tenant-id header)" },
        { status: 401 }
      );
    }

    // Iniciar ciclo de sync
    const result = await startSyncCycle(tenantId);

    return NextResponse.json({
      success: result.success,
      data: {
        pushed: result.pushed,
        pulled: result.pulled,
        resolved: result.resolved,
        duration: result.duration,
      },
      errors: result.errors,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error occurred";

    console.error("[SYNC API] Error en POST /api/sync:", error);

    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/sync
 * Retorna estado de sync para el tenant
 */
export async function GET(request: NextRequest) {
  try {
    const tenantId = request.headers.get("x-tenant-id");

    if (!tenantId) {
      return NextResponse.json(
        { error: "Missing tenant context (x-tenant-id header)" },
        { status: 401 }
      );
    }

    // STUB: Retornar estado de sync (que llegó como último)
    // En siguiente sprint, agregar persistencia de últimas sincronizaciones

    return NextResponse.json({
      tenantId,
      status: "ready",
      message: "Sync endpoint ready for tenant " + tenantId,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error occurred";

    console.error("[SYNC API] Error en GET /api/sync:", error);

    return NextResponse.json(
      {
        error: message,
      },
      { status: 500 }
    );
  }
}
