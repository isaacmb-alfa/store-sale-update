import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export async function POST(request: NextRequest) {
  try {
    console.log("🌱 Iniciando seed de usuarios...\n");

    const hashedPassword = await bcrypt.hash("Tienda123!", 10);

    // Crear usuarios de prueba con upsert
    const admin = await prisma.user.upsert({
      where: { email: "admin@tienda.com" },
      update: { password: hashedPassword },
      create: {
        email: "admin@tienda.com",
        name: "Administrador",
        password: hashedPassword,
        role: "ADMIN",
        image: "https://api.dicebear.com/7.x/avataaars/svg?seed=admin",
      },
    });

    const encargado = await prisma.user.upsert({
      where: { email: "encargado@tienda.com" },
      update: { password: hashedPassword },
      create: {
        email: "encargado@tienda.com",
        name: "Encargado Tienda",
        password: hashedPassword,
        role: "ENCARGADO",
        image: "https://api.dicebear.com/7.x/avataaars/svg?seed=encargado",
      },
    });

    const vendedor = await prisma.user.upsert({
      where: { email: "vendedor@tienda.com" },
      update: { password: hashedPassword },
      create: {
        email: "vendedor@tienda.com",
        name: "Vendedor",
        password: hashedPassword,
        role: "VENDEDOR",
        image: "https://api.dicebear.com/7.x/avataaars/svg?seed=vendedor",
      },
    });

    console.log("✅ Usuarios creados:");
    console.log(`   Admin: ${admin.email} (contraseña: Tienda123!)`);
    console.log(`   Encargado: ${encargado.email} (contraseña: Tienda123!)`);
    console.log(`   Vendedor: ${vendedor.email} (contraseña: Tienda123!)`);

    return NextResponse.json(
      {
        success: true,
        message: "Usuarios de prueba creados exitosamente",
        users: [
          {
            id: admin.id,
            email: admin.email,
            name: admin.name,
            role: admin.role,
          },
          {
            id: encargado.id,
            email: encargado.email,
            name: encargado.name,
            role: encargado.role,
          },
          {
            id: vendedor.id,
            email: vendedor.email,
            name: vendedor.name,
            role: vendedor.role,
          },
        ],
        credentials: {
          password: "Tienda123!",
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("❌ Error al crear usuarios:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Error desconocido",
      },
      { status: 500 }
    );
  }
}
