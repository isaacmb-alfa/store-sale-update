import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    console.log("🌱 Iniciando seed de productos desde API...\n");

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
          description: "Dulces sueltos y menudeo",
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
          description: "Bebidas y refrescos",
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
          description: "Productos de chocolate",
        },
      }),
    ]);

    const segmentMap: Record<string, string> = {
      dulces_sueltos: segments[0].id,
      refrescos: segments[1].id,
      chocolates: segments[2].id,
    };

    // 2. Crear categorías usando segmentId
    const categories = [
      {
        name: "Dulces Sueltos",
        slug: "dulces-sueltos",
        segmentId: segmentMap.dulces_sueltos,
        marginPercentage: 0.7,
        description: "Gomitas, paletas, caramelos, chicles",
      },
      {
        name: "Chocolates",
        slug: "chocolates",
        segmentId: segmentMap.chocolates,
        marginPercentage: 0.4,
        description: "Snickers, Hershey's, Kinder, Ferrero",
      },
      {
        name: "Galletas",
        slug: "galletas",
        segmentId: segmentMap.dulces_sueltos,
        marginPercentage: 0.45,
        description: "Oreo, Marías, Chokis, Surtido Rico",
      },
      {
        name: "Refrescos/Bebidas",
        slug: "refrescos",
        segmentId: segmentMap.refrescos,
        marginPercentage: 0.32,
        description: "Coca-Cola, agua, jugos, energéticas",
      },
      {
        name: "Botanas y Frituras",
        slug: "botanas",
        segmentId: segmentMap.dulces_sueltos,
        marginPercentage: 0.5,
        description: "Sabritas, Ruffles, palomitas, cacahuates",
      },
      {
        name: "Snacks Empacados",
        slug: "snacks",
        segmentId: segmentMap.dulces_sueltos,
        marginPercentage: 0.55,
        description: "Granolas, barras de cereal, nueces",
      },
    ];

    const createdCategories = [];
    for (const cat of categories) {
      const result = await prisma.category.upsert({
        where: { slug: cat.slug },
        update: cat,
        create: cat,
      });
      createdCategories.push(result);
    }

    // 2. Productos por categoría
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
        { name: "Coca-Cola 500ml", cost: 5.0, stock: 150, unit: "botella" },
        { name: "Sprite 500ml", cost: 5.0, stock: 140, unit: "botella" },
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
            categoryId: category.id,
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
    }

    // 3. Generar resumen
    const summary: any = [];
    for (const category of createdCategories) {
      const categoryProducts = await prisma.product.findMany({
        where: { categoryId: category.id },
      });

      const totalStock = categoryProducts.reduce(
        (sum: number, p: any) => sum + p.stockQuantity,
        0
      );

      summary.push({
        category: category.name,
        products: categoryProducts.length,
        stock: totalStock,
        margin: `${(category.marginPercentage * 100).toFixed(0)}%`,
      });
    }

    return NextResponse.json({
      success: true,
      message: "✨ Seed de productos completado exitosamente!",
      stats: {
        totalProducts,
        categories: createdCategories.length,
        summary,
      },
    });
  } catch (error) {
    console.error("❌ Error en seed:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Error desconocido",
      },
      { status: 500 }
    );
  }
}
