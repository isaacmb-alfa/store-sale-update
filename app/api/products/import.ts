import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { calcSuggestedPrice } from '@/lib/types'
import { Product } from '@/lib/types'

// POST /api/products/import - Importar productos desde CSV/Excel
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { products: productsToImport } = body

    if (!Array.isArray(productsToImport) || productsToImport.length === 0) {
      return NextResponse.json({ error: 'No products to import' }, { status: 400 })
    }

    const results = {
      created: 0,
      updated: 0,
      skipped: 0,
      errors: [] as { sku: string; error: string }[],
    }

    for (const importedProduct of productsToImport) {
      try {
        const {
          sku,
          name,
          categoryId,
          categoryName,
          costPrice,
          sellingPrice,
          suggestedPrice,
          stockQuantity,
          minStock,
          unit,
          barcode,
          active,
          priceIsManual,
        } = importedProduct as Partial<Product>

        // Validar campos requeridos mínimos
        if (!name || (!categoryId && !categoryName)) {
          results.skipped++
          results.errors.push({
            sku: sku || 'nuevo',
            error: 'Falta nombre o categoría',
          })
          continue
        }

        let finalCategoryId = categoryId;

        // Si no hay categoryId, buscar por nombre
        if (!finalCategoryId && categoryName) {
          const foundCategory = await prisma.category.findFirst({
            where: {
              name: {
                equals: categoryName,
                mode: 'insensitive'
              }
            }
          });
          
          if (foundCategory) {
            finalCategoryId = foundCategory.id;
          } else {
            results.skipped++
            results.errors.push({
              sku: sku || name,
              error: `Categoría no encontrada: ${categoryName}`,
            })
            continue
          }
        }

        // Verificar que la categoría existe (si se proporcionó ID)
        const category = await prisma.category.findUnique({
          where: { id: finalCategoryId },
        })

        if (!category) {
          results.skipped++
          results.errors.push({
            sku: sku || name,
            error: `ID de categoría no válido: ${finalCategoryId}`,
          })
          continue
        }

        // Generar SKU si no existe y es un producto nuevo
        const actualSku = sku || `SKU-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

        // Buscar producto existente por SKU
        const existingProduct = sku 
          ? await prisma.product.findUnique({ where: { sku } })
          : null;

        if (existingProduct) {
          // Actualizar producto existente
          await prisma.product.update({
            where: { id: existingProduct.id },
            data: {
              name,
              categoryId: finalCategoryId as string,
              costPrice: costPrice || existingProduct.costPrice,
              sellingPrice:
                sellingPrice ||
                calcSuggestedPrice(costPrice || existingProduct.costPrice, category.marginPercentage),
              stockQuantity: stockQuantity !== undefined ? stockQuantity : existingProduct.stockQuantity,
              minStock: minStock !== undefined ? minStock : existingProduct.minStock,
              unit: unit || existingProduct.unit,
              barcode: barcode || existingProduct.barcode,
              active: active !== undefined ? active : true,
            },
          })
          results.updated++
        } else {
          // Crear nuevo producto
          await prisma.product.create({
            data: {
              sku: actualSku,
              name,
              categoryId: finalCategoryId as string,
              costPrice: costPrice || 0,
              sellingPrice: sellingPrice || calcSuggestedPrice(costPrice || 0, category.marginPercentage),
              stockQuantity: stockQuantity || 0,
              minStock: minStock || 10,
              unit: unit || 'pieza',
              barcode: barcode || null,
              active: active !== undefined ? active : true,
            },
          })
          results.created++
        }
      } catch (error) {
        const sku = (importedProduct as any).sku || 'unknown'
        const errorMsg = error instanceof Error ? error.message : 'Unknown error'
        results.errors.push({ sku, error: errorMsg })
      }
    }

    return NextResponse.json(
      {
        message: 'Import completed',
        ...results,
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Error importing products:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to import products' },
      { status: 500 }
    )
  }
}
