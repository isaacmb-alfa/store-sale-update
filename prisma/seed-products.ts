import "dotenv/config";
import { Pool, neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";
import ws from "ws";

// Enable WebSocket for Neon
neonConfig.webSocketConstructor = ws;

// Configure Neon adapter
const connectionString = `${process.env.DATABASE_URL}`;
const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });

async function seedProducts() {
  console.log("🌱 Iniciando seed de productos...\n");

  // 1. Crear segmentos primero
  const segments = await Promise.all([
    prisma.segment.upsert({
      where: { slug: "dulces_sueltos" },
      update: {},
      create: {
        name: "Dulces Sueltos",
        slug: "dulces_sueltos",
        color: "bg-amber-100",
        textColor: "text-amber-800",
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
      },
    }),
  ]);

  const segmentMap: Record<string, string> = {
    dulces_sueltos: segments[0].id,
    refrescos: segments[1].id,
    chocolates: segments[2].id,
  };

  // 2. Crear categorías con márgenes según documento requisitos (sección 4.3)
  const categories = [
    {
      name: "Dulces Sueltos",
      slug: "dulces-sueltos",
      segmentId: segmentMap.dulces_sueltos,
      marginPercentage: 0.7, // 70% margen
      description: "Gomitas, paletas, caramelos, chicles",
    },
    {
      name: "Chocolates",
      slug: "chocolates",
      segmentId: segmentMap.chocolates,
      marginPercentage: 0.4, // 40% margen
      description: "Snickers, Hershey's, Kinder, Ferrero",
    },
    {
      name: "Galletas",
      slug: "galletas",
      segmentId: segmentMap.dulces_sueltos,
      marginPercentage: 0.45, // 45% margen
      description: "Oreo, Marías, Chokis, Surtido Rico",
    },
    {
      name: "Refrescos/Bebidas",
      slug: "refrescos",
      segmentId: segmentMap.refrescos,
      marginPercentage: 0.32, // 32% margen
      description: "Coca-Cola, agua, jugos, energéticas",
    },
    {
      name: "Botanas y Frituras",
      slug: "botanas",
      segmentId: segmentMap.dulces_sueltos,
      marginPercentage: 0.5, // 50% margen
      description: "Sabritas, Ruffles, palomitas, cacahuates",
    },
    {
      name: "Snacks Empacados",
      slug: "snacks",
      segmentId: segmentMap.dulces_sueltos,
      marginPercentage: 0.55, // 55% margen
      description: "Granolas, barras de cereal, nueces",
    },
  ];

  console.log(`📦 Creando ${categories.length} categorías...`);

  const createdCategories = await Promise.all(
    categories.map((cat) =>
      prisma.category.upsert({
        where: { slug: cat.slug },
        update: cat,
        create: cat,
      })
    )
  );

  console.log(`✅ Categorías creadas:\n`);
  createdCategories.forEach((cat) => {
    console.log(
      `   ${cat.name} (${(cat.marginPercentage * 100).toFixed(0)}% margen)`
    );
  });

  // 2. Definir productos por categoría
  const productsByCategory: Record<string, any[]> = {
    "dulces-sueltos": [
      { name: "Gomitas Sour", cost: 2.5, stock: 100 },
      { name: "Paletas Chupetín", cost: 1.2, stock: 150 },
      { name: "Caramelos Duros Surtido", cost: 3.0, stock: 80 },
      { name: "Chicles Burbuja", cost: 2.0, stock: 120 },
      { name: "Ositos de Goma", cost: 2.8, stock: 90 },
    ],
    chocolates: [
      { name: "Snickers", cost: 3.5, stock: 60 },
      { name: "Hershey's", cost: 3.0, stock: 75 },
      { name: "Kinder Barras", cost: 4.5, stock: 50 },
      { name: "Ferrero Rocher", cost: 5.0, stock: 40 },
      { name: "Dove Chocolate", cost: 4.0, stock: 55 },
    ],
    galletas: [
      { name: "Oreo Doble Relleno", cost: 3.5, stock: 70 },
      { name: "Marías Tradicionales", cost: 2.0, stock: 100 },
      { name: "Chokis Original", cost: 2.5, stock: 85 },
      { name: "Surtido Rico", cost: 4.0, stock: 60 },
      { name: "Galletas de Avena", cost: 3.0, stock: 75 },
    ],
    refrescos: [
      {
        name: "Coca-Cola 500ml",
        cost: 5.0,
        stock: 150,
        unit: "botella",
      },
      {
        name: "Sprite 500ml",
        cost: 5.0,
        stock: 140,
        unit: "botella",
      },
      { name: "Agua Purificada 1L", cost: 2.5, stock: 200, unit: "botella" },
      { name: "Jugo Natural Naranja", cost: 4.0, stock: 100, unit: "botella" },
      { name: "Bebida Energética", cost: 8.0, stock: 50, unit: "lata" },
    ],
    botanas: [
      { name: "Sabritas Original", cost: 2.5, stock: 120 },
      { name: "Ruffles Jamón Serrano", cost: 3.0, stock: 95 },
      { name: "Palomitas Caseras", cost: 2.0, stock: 110 },
      { name: "Cacahuates Tostados", cost: 3.5, stock: 80 },
      { name: "Chicharrones", cost: 4.0, stock: 70 },
    ],
    snacks: [
      { name: "Granola Natural", cost: 4.5, stock: 60 },
      { name: "Barras de Cereal", cost: 3.5, stock: 75 },
      { name: "Nueces de la India", cost: 6.0, stock: 45 },
      { name: "Almendras Tostadas", cost: 5.5, stock: 50 },
      { name: "Trail Mix", cost: 5.0, stock: 55 },
    ],
  };

  console.log(`\n🛍️ Creando productos...\n`);

  let totalProducts = 0;

  for (const category of createdCategories) {
    const products = productsByCategory[category.slug] || [];

    for (let i = 0; i < products.length; i++) {
      const product = products[i];
      const suggestedPrice =
        product.cost / (1 - category.marginPercentage);

      await prisma.product.upsert({
        where: {
          sku: `${category.slug.toUpperCase()}-${String(i + 1).padStart(3, "0")}`,
        },
        update: {},
        create: {
          name: product.name,
          sku: `${category.slug.toUpperCase()}-${String(i + 1).padStart(3, "0")}`,
          category: { connect: { id: category.id } },
          costPrice: product.cost,
          sellingPrice: parseFloat(suggestedPrice.toFixed(2)),
          stockQuantity: product.stock,
          minStock: 10,
          unit: product.unit || "pieza",
          active: true,
        },
      });

      totalProducts++;
    }

    console.log(
      `   ✅ ${products.length} productos de "${category.name}" creados`
    );
  }

  console.log(`\n📊 Total: ${totalProducts} productos en la base de datos\n`);

  // 3. Mostrar resumen
  console.log("📋 RESUMEN DE INVENTARIO\n");
  console.log("Categoría               | Productos | Stock Total | Margen%");
  console.log("-".repeat(65));

  for (const category of createdCategories) {
    const productCount = productsByCategory[category.slug]?.length || 0;
    let totalStock = 0;

    const categoryProducts = await prisma.product.findMany({
      where: { categoryId: category.id },
    });

    totalStock = categoryProducts.reduce(
      (sum, p) => sum + p.stockQuantity,
      0
    );

    console.log(
      `${category.name.padEnd(23)} | ${String(productCount).padEnd(9)} | ${String(totalStock).padEnd(11)} | ${(category.marginPercentage * 100).toFixed(0)}%`
    );
  }

  console.log("\n✨ Seed completado exitosamente!");
}

seedProducts()
  .catch((e) => {
    console.error("❌ Error en seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
