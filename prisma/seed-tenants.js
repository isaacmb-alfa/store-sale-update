require("dotenv").config({ path: ".env" });

const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");
const { Pool } = require("pg");
const bcrypt = require("bcryptjs");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({
  adapter,
});

async function main() {
  console.log("🌱 Iniciando seed para 2 tenants independientes...\n");

  // ===== TENANT 1: Tienda A (Ropa) =====
  const tenantA = await prisma.tenant.upsert({
    where: { slug: "tienda-a-ropa" },
    update: {},
    create: {
      name: "Tienda A - Ropa",
      slug: "tienda-a-ropa",
      description: "Tienda de ropa y accesorios",
      plan: "pro",
    },
  });

  console.log(`✅ Tenant A creado: ${tenantA.name}`);

  // Usuarios para Tenant A
  const superAdminA = await prisma.user.upsert({
    where: { email: "superadmin@tienda-a.com" },
    update: {},
    create: {
      tenantId: tenantA.id,
      email: "superadmin@tienda-a.com",
      name: "Super Admin A",
      password: await bcrypt.hash("SuperAdmin@2026", 10),
      role: "SUPER_ADMIN",
    },
  });

  const adminA = await prisma.user.upsert({
    where: { email: "admin@tienda-a.com" },
    update: {},
    create: {
      tenantId: tenantA.id,
      email: "admin@tienda-a.com",
      name: "Admin Tienda A",
      password: await bcrypt.hash("Admin@2026", 10),
      role: "ADMIN",
    },
  });

  const encargadoA = await prisma.user.upsert({
    where: { email: "encargado@tienda-a.com" },
    update: {},
    create: {
      tenantId: tenantA.id,
      email: "encargado@tienda-a.com",
      name: "Encargado Tienda A",
      password: await bcrypt.hash("Encargado@2026", 10),
      role: "ENCARGADO",
    },
  });

  const vendedorA = await prisma.user.upsert({
    where: { email: "vendedor@tienda-a.com" },
    update: {},
    create: {
      tenantId: tenantA.id,
      email: "vendedor@tienda-a.com",
      name: "Vendedor Tienda A",
      password: await bcrypt.hash("Vendedor@2026", 10),
      role: "VENDEDOR",
    },
  });

  console.log(
    `👥 Usuarios Tenant A: ${superAdminA.name}, ${adminA.name}, ${encargadoA.name}, ${vendedorA.name}`
  );

  // Segmentos para Tenant A (Ropa)
  const segmentoRopaA = await prisma.segment.upsert({
    where: {
      tenantId_slug: { tenantId: tenantA.id, slug: "ropa-casual" },
    },
    update: {},
    create: {
      tenantId: tenantA.id,
      name: "Ropa Casual",
      slug: "ropa-casual",
      color: "bg-blue-100",
      textColor: "text-blue-800",
      description: "Prendas casuales y confortables",
    },
  });

  const segmentoAccesoriosA = await prisma.segment.upsert({
    where: {
      tenantId_slug: { tenantId: tenantA.id, slug: "accesorios" },
    },
    update: {},
    create: {
      tenantId: tenantA.id,
      name: "Accesorios",
      slug: "accesorios",
      color: "bg-purple-100",
      textColor: "text-purple-800",
      description: "Complementos y accesorios",
    },
  });

  console.log(
    `📂 Segmentos Tenant A: ${segmentoRopaA.name}, ${segmentoAccesoriosA.name}`
  );

  // Categorías para Tenant A
  const categCamisasA = await prisma.category.upsert({
    where: {
      tenantId_slug: { tenantId: tenantA.id, slug: "camisas" },
    },
    update: {},
    create: {
      tenantId: tenantA.id,
      segmentId: segmentoRopaA.id,
      name: "Camisas",
      slug: "camisas",
      marginPercentage: 40,
      description: "Camisas de diferentes tipos",
    },
  });

  const categPantalonesA = await prisma.category.upsert({
    where: {
      tenantId_slug: { tenantId: tenantA.id, slug: "pantalones" },
    },
    update: {},
    create: {
      tenantId: tenantA.id,
      segmentId: segmentoRopaA.id,
      name: "Pantalones",
      slug: "pantalones",
      marginPercentage: 45,
      description: "Pantalones y jeans",
    },
  });

  console.log(
    `📋 Categorías Tenant A: ${categCamisasA.name}, ${categPantalonesA.name}`
  );

  // Productos para Tenant A
  await prisma.product.upsert({
    where: {
      tenantId_sku: { tenantId: tenantA.id, sku: "CAMISA-AZUL-001" },
    },
    update: {},
    create: {
      tenantId: tenantA.id,
      categoryId: categCamisasA.id,
      name: "Camisa Azul Clásica",
      sku: "CAMISA-AZUL-001",
      barcode: "7891234567890001",
      costPrice: 15,
      sellingPrice: 25,
      unit: "pieza",
      stockQuantity: 50,
      minStock: 10,
      active: true,
    },
  });

  await prisma.product.upsert({
    where: {
      tenantId_sku: { tenantId: tenantA.id, sku: "JEANS-NEGRO-001" },
    },
    update: {},
    create: {
      tenantId: tenantA.id,
      categoryId: categPantalonesA.id,
      name: "Jeans Negro Clásico",
      sku: "JEANS-NEGRO-001",
      barcode: "7891234567890002",
      costPrice: 20,
      sellingPrice: 40,
      unit: "pieza",
      stockQuantity: 30,
      minStock: 5,
      active: true,
    },
  });

  console.log(`📦 Productos Tenant A: Camisa Azul, Jeans Negro`);

  // ===== TENANT 2: Tienda B (Electrónica) =====
  const tenantB = await prisma.tenant.upsert({
    where: { slug: "tienda-b-electronica" },
    update: {},
    create: {
      name: "Tienda B - Electrónica",
      slug: "tienda-b-electronica",
      description: "Tienda de artículos electrónicos",
      plan: "basic",
    },
  });

  console.log(`\n✅ Tenant B creado: ${tenantB.name}`);

  // Usuarios para Tenant B
  const adminB = await prisma.user.upsert({
    where: { email: "admin@tienda-b.com" },
    update: {},
    create: {
      tenantId: tenantB.id,
      email: "admin@tienda-b.com",
      name: "Admin Tienda B",
      password: await bcrypt.hash("Admin@2026", 10),
      role: "ADMIN",
    },
  });

  const encargadoB = await prisma.user.upsert({
    where: { email: "encargado@tienda-b.com" },
    update: {},
    create: {
      tenantId: tenantB.id,
      email: "encargado@tienda-b.com",
      name: "Encargado Tienda B",
      password: await bcrypt.hash("Encargado@2026", 10),
      role: "ENCARGADO",
    },
  });

  const vendedorB = await prisma.user.upsert({
    where: { email: "vendedor@tienda-b.com" },
    update: {},
    create: {
      tenantId: tenantB.id,
      email: "vendedor@tienda-b.com",
      name: "Vendedor Tienda B",
      password: await bcrypt.hash("Vendedor@2026", 10),
      role: "VENDEDOR",
    },
  });

  console.log(
    `👥 Usuarios Tenant B: ${adminB.name}, ${encargadoB.name}, ${vendedorB.name}`
  );

  // Segmentos para Tenant B (Electrónica)
  const segmentoCableB = await prisma.segment.upsert({
    where: {
      tenantId_slug: { tenantId: tenantB.id, slug: "cables-conectores" },
    },
    update: {},
    create: {
      tenantId: tenantB.id,
      name: "Cables y Conectores",
      slug: "cables-conectores",
      color: "bg-red-100",
      textColor: "text-red-800",
      description: "Cables y conectores varios",
    },
  });

  const segmentoAdaptadoresB = await prisma.segment.upsert({
    where: {
      tenantId_slug: { tenantId: tenantB.id, slug: "adaptadores" },
    },
    update: {},
    create: {
      tenantId: tenantB.id,
      name: "Adaptadores",
      slug: "adaptadores",
      color: "bg-orange-100",
      textColor: "text-orange-800",
      description: "Adaptadores de energía y conexión",
    },
  });

  console.log(
    `📂 Segmentos Tenant B: ${segmentoCableB.name}, ${segmentoAdaptadoresB.name}`
  );

  // Categorías para Tenant B
  const categCablesUSB = await prisma.category.upsert({
    where: {
      tenantId_slug: { tenantId: tenantB.id, slug: "cables-usb" },
    },
    update: {},
    create: {
      tenantId: tenantB.id,
      segmentId: segmentoCableB.id,
      name: "Cables USB",
      slug: "cables-usb",
      marginPercentage: 50,
      description: "Cables USB de diferentes tipos",
    },
  });

  const categCargadoresB = await prisma.category.upsert({
    where: {
      tenantId_slug: { tenantId: tenantB.id, slug: "cargadores" },
    },
    update: {},
    create: {
      tenantId: tenantB.id,
      segmentId: segmentoAdaptadoresB.id,
      name: "Cargadores",
      slug: "cargadores",
      marginPercentage: 55,
      description: "Cargadores para diversos dispositivos",
    },
  });

  console.log(
    `📋 Categorías Tenant B: ${categCablesUSB.name}, ${categCargadoresB.name}`
  );

  // Productos para Tenant B
  await prisma.product.upsert({
    where: {
      tenantId_sku: {
        tenantId: tenantB.id,
        sku: "CABLE-USB-TYPE-C-001",
      },
    },
    update: {},
    create: {
      tenantId: tenantB.id,
      categoryId: categCablesUSB.id,
      name: "Cable USB Type-C 2m",
      sku: "CABLE-USB-TYPE-C-001",
      barcode: "7891234567890101",
      costPrice: 3,
      sellingPrice: 9,
      unit: "pieza",
      stockQuantity: 200,
      minStock: 30,
      active: true,
    },
  });

  await prisma.product.upsert({
    where: {
      tenantId_sku: {
        tenantId: tenantB.id,
        sku: "CARGADOR-USB-20W-001",
      },
    },
    update: {},
    create: {
      tenantId: tenantB.id,
      categoryId: categCargadoresB.id,
      name: "Cargador USB 20W",
      sku: "CARGADOR-USB-20W-001",
      barcode: "7891234567890102",
      costPrice: 8,
      sellingPrice: 18,
      unit: "pieza",
      stockQuantity: 100,
      minStock: 15,
      active: true,
    },
  });

  console.log(`📦 Productos Tenant B: Cable USB Type-C, Cargador USB 20W`);

  console.log("\n✨ Seed completado exitosamente\n");
  console.log("📊 Resumen:");
  console.log(
    `   - Tenant A (Ropa): 4 usuarios, 2 segmentos, 2 categorías, 2 productos`
  );
  console.log(
    `   - Tenant B (Electrónica): 3 usuarios, 2 segmentos, 2 categorías, 2 productos`
  );
  console.log("\n🔐 Credenciales para login:");
  console.log("   Tienda A:");
  console.log("     - admin@tienda-a.com / Admin@2026");
  console.log("     - encargado@tienda-a.com / Encargado@2026");
  console.log("     - vendedor@tienda-a.com / Vendedor@2026");
  console.log("   Tienda B:");
  console.log("     - admin@tienda-b.com / Admin@2026");
  console.log("     - encargado@tienda-b.com / Encargado@2026");
  console.log("     - vendedor@tienda-b.com / Vendedor@2026");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
