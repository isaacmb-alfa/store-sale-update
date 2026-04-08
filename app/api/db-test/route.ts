import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {

  try {
    // Test de conexión simple
    await prisma.$queryRaw`SELECT 1`;

    // Obtener lista de tablas
    const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public' 
      ORDER BY tablename
    `;

    const tableNames = tables.map((t) => t.tablename);

    return NextResponse.json({
      connected: true,
      message: "✅ Conexión a Neon exitosa",
      tables: tableNames,
    });
  } catch (error: any) {
    console.error("Database connection error:", error);
    return NextResponse.json(
      {
        connected: false,
        message: "❌ Error al conectar a la base de datos",
        tables: [],
        error: error?.message || String(error),
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}
