import "dotenv/config";
import { Pool, neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";
import ws from "ws";
import bcrypt from "bcryptjs";

// Enable WebSocket for Neon
neonConfig.webSocketConstructor = ws;

// Configuración del adaptador de Neon
const connectionString = `${process.env.DATABASE_URL}`;
const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });

// Cargar contraseñas desde variables de entorno
// Nunca codificar contraseñas en el código fuente
const SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD || "change-me-in-.env";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "change-me-in-.env";
const ENCARGADO_PASSWORD = process.env.ENCARGADO_PASSWORD || "change-me-in-.env";
const VENDEDOR_PASSWORD = process.env.VENDEDOR_PASSWORD || "change-me-in-.env";

async function main() {
  console.log("🌱 Iniciando seed de la base de datos...");

  // Hashear contraseñas
  const superAdminHash = await bcrypt.hash(SUPER_ADMIN_PASSWORD, 12);
  const adminHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  const encargadoHash = await bcrypt.hash(ENCARGADO_PASSWORD, 10);
  const vendedorHash = await bcrypt.hash(VENDEDOR_PASSWORD, 10);

  // Crear Super Admin (acceso completo)
  const superAdmin = await prisma.user.upsert({
    where: { email: "superadmin@sweetstore.mx" },
    update: {
      password: superAdminHash,
      role: "SUPER_ADMIN",
      name: "Super Administrador"
    },
    create: {
      email: "superadmin@sweetstore.mx",
      name: "Super Administrador",
      password: superAdminHash,
      role: "SUPER_ADMIN",
      image: "https://api.dicebear.com/7.x/avataaars/svg?seed=superadmin",
    },
  });

  // Crear Admin
  const admin = await prisma.user.upsert({
    where: { email: "admin@tienda.com" },
    update: { password: adminHash },
    create: {
      email: "admin@tienda.com",
      name: "Administrador",
      password: adminHash,
      role: "ADMIN",
      image: "https://api.dicebear.com/7.x/avataaars/svg?seed=admin",
    },
  });

  // Crear Encargado
  const encargado = await prisma.user.upsert({
    where: { email: "encargado@tienda.com" },
    update: { password: encargadoHash },
    create: {
      email: "encargado@tienda.com",
      name: "Encargado Tienda",
      password: encargadoHash,
      role: "ENCARGADO",
      image: "https://api.dicebear.com/7.x/avataaars/svg?seed=encargado",
    },
  });

  // Crear Vendedor
  const vendedor = await prisma.user.upsert({
    where: { email: "vendedor@tienda.com" },
    update: { password: vendedorHash },
    create: {
      email: "vendedor@tienda.com",
      name: "Vendedor",
      password: vendedorHash,
      role: "VENDEDOR",
      image: "https://api.dicebear.com/7.x/avataaars/svg?seed=vendedor",
    },
  });

  console.log("✅ Usuarios creados/actualizados:");
  console.log(`   Super Admin: ${superAdmin.email} (rol: SUPER_ADMIN)`);
  console.log(`   Admin: ${admin.email} (rol: ADMIN)`);
  console.log(`   Encargado: ${encargado.email} (rol: ENCARGADO)`);
  console.log(`   Vendedor: ${vendedor.email} (rol: VENDEDOR)`);

  // Crear segmentos de ejemplo
  const segments = await Promise.all([
    prisma.segment.upsert({
      where: { slug: "dulces_sueltos" },
      update: {},
      create: {
        name: "Dulces Sueltos",
        slug: "dulces_sueltos",
        color: "bg-amber-100",
        textColor: "text-amber-800",
        description: "Gomitas, paletas, caramelos",
      },
    }),
    prisma.segment.upsert({
      where: { slug: "refrescos" },
      update: {},
      create: {
        name: "Refrescos",
        slug: "refrescos",
        color: "bg-blue-100",
        textColor: "text-blue-800",
        description: "Bebidas, refrescos, jugos",
      },
    }),
    prisma.segment.upsert({
      where: { slug: "chocolates" },
      update: {},
      create: {
        name: "Chocolates",
        slug: "chocolates",
        color: "bg-stone-100",
        textColor: "text-stone-800",
        description: "Chocolates y derivados",
      },
    }),
  ]);

  console.log("✅ Segmentos creados:");
  segments.forEach((seg) => console.log(`   ${seg.name}`));

  // Crear o actualizar categorías de ejemplo
  const categoryDulces = await prisma.category.upsert({
    where: { slug: "dulces" },
    update: {
      segmentId: segments[0].id,
      marginPercentage: 0.4,
      description: "Caramelos, chocolates y golosinas",
    },
    create: {
      name: "Dulces",
      slug: "dulces",
      segmentId: segments[0].id,
      marginPercentage: 0.4,
      description: "Caramelos, chocolates y golosinas",
    },
  });

  const categoryBebidas = await prisma.category.upsert({
    where: { slug: "bebidas" },
    update: {
      segmentId: segments[1].id,
      marginPercentage: 0.35,
      description: "Refrescos, jugos y bebidas",
    },
    create: {
      name: "Bebidas",
      slug: "bebidas",
      segmentId: segments[1].id,
      marginPercentage: 0.35,
      description: "Refrescos, jugos y bebidas",
    },
  });

  console.log("✅ Categorías creadas:");
  console.log(`   ${categoryDulces.name}`);
  console.log(`   ${categoryBebidas.name}`);

  // Crear o actualizar productos de ejemplo
  const product1 = await prisma.product.upsert({
    where: { sku: "CHOC-001" },
    update: {
      categoryId: categoryDulces.id,
      stockQuantity: 50,
      minStock: 10,
      costPrice: 2.5,
      sellingPrice: 5.99,
    },
    create: {
      name: "Chocolate Premium",
      sku: "CHOC-001",
      categoryId: categoryDulces.id,
      stockQuantity: 50,
      minStock: 10,
      costPrice: 2.5,
      sellingPrice: 5.99,
      unit: "pieza",
    },
  });

  const product2 = await prisma.product.upsert({
    where: { sku: "JUG-001" },
    update: {
      categoryId: categoryBebidas.id,
      stockQuantity: 100,
      minStock: 20,
      costPrice: 1.0,
      sellingPrice: 2.5,
    },
    create: {
      name: "Jugo Natural",
      sku: "JUG-001",
      categoryId: categoryBebidas.id,
      stockQuantity: 100,
      minStock: 20,
      costPrice: 1.0,
      sellingPrice: 2.5,
      unit: "pieza",
    },
  });

  console.log("✅ Productos creados:");
  console.log(`   ${product1.name}`);
  console.log(`   ${product2.name}`);

  console.log("✨ Seed completado con éxito!");
  console.log("\n📋 CREDENCIALES DE ACCESO (guardar en lugar seguro):");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error("❌ Error en seed:", e);
    await prisma.$disconnect();
    process.exit(1);
  });