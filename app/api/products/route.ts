import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { calcSuggestedPrice } from '@/lib/types'

// GET /api/products - Obtener todos los productos
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const products = await prisma.product.findMany({
      where: {
        active: true
      },
      include: {
        category: {
          include: {
            segment: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    })

    // Transformar datos al formato esperado
    const formattedProducts = products.map((p: any) => ({
      id: p.id,
      name: p.name,
      sku: p.sku || '',
      categoryId: p.categoryId,
      categoryName: p.category?.name || '',
      segmentId: p.category?.segment?.id || '',
      segmentName: p.category?.segment?.name || '',
      costPrice: p.costPrice,
      sellingPrice: p.sellingPrice,
      suggestedPrice: calcSuggestedPrice(p.costPrice, p.category.marginPercentage),
      stockQuantity: p.stockQuantity,
      minStock: p.minStock,
      unit: p.unit as 'pieza' | 'litro' | 'gramo' | 'caja',
      active: p.active,
      barcode: p.barcode || '',
      priceIsManual: false,
    }))

    return NextResponse.json(formattedProducts)
  } catch (error) {
    console.error('Error fetching products:', error)
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    )
  }
}

// POST /api/products - Crear nuevo producto
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      name,
      sku,
      categoryId,
      costPrice,
      sellingPrice,
      stockQuantity,
      minStock,
      unit,
      active,
    } = body

    // Validar campos requeridos
    if (!name || !categoryId || costPrice === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Verificar que la categoría existe
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
    })

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      )
    }

    const product = await prisma.product.create({
      data: {
        name,
        sku: sku || `SKU-${Date.now()}`,
        categoryId,
        costPrice,
        sellingPrice: sellingPrice || calcSuggestedPrice(costPrice, category.marginPercentage),
        stockQuantity: stockQuantity || 0,
        minStock: minStock || 10,
        unit: unit || 'pieza',
        active: active !== false,
      },
      include: {
        category: {
          include: {
            segment: true,
          },
        },
      },
    })

    const suggestedPrice = calcSuggestedPrice(product.costPrice, product.category.marginPercentage)

    return NextResponse.json(
      {
        id: product.id,
        name: product.name,
        sku: product.sku || '',
        categoryId: product.categoryId,
        categoryName: product.category?.name || '',
        segmentId: product.category?.segmentId || '',
        segmentName: (product.category as any)?.segment?.name || '',
        costPrice: product.costPrice,
        sellingPrice: product.sellingPrice,
        suggestedPrice,
        stockQuantity: product.stockQuantity,
        minStock: product.minStock,
        unit: product.unit,
        active: product.active,
        barcode: product.barcode || '',
        priceIsManual: false,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Error creating product:', error)
    return NextResponse.json(
      { error: 'Failed to create product' },
      { status: 500 }
    )
  }
}

// DELETE /api/products - Eliminación masiva
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { ids } = body

    if (!ids || !Array.isArray(ids)) {
      return NextResponse.json({ error: 'Invalid IDs' }, { status: 400 })
    }

    // Intentamos eliminar lo que podamos
    // Aquellos que fallen por integridad referencial (P2003 en Prisma) los desactivamos
    const results = await Promise.allSettled(
      ids.map(async (id) => {
        try {
          await prisma.product.delete({ where: { id } })
          return { id, action: 'deleted' }
        } catch (err: any) {
          if (err.code === 'P2003') {
            await prisma.product.update({
              where: { id },
              data: { active: false }
            })
            return { id, action: 'deactivated' }
          }
          throw err
        }
      })
    )

    return NextResponse.json({ 
      message: 'Bulk action completed', 
      deletedCount: results.filter(r => r.status === 'fulfilled' && (r.value as any).action === 'deleted').length,
      deactivatedCount: results.filter(r => r.status === 'fulfilled' && (r.value as any).action === 'deactivated').length,
    })
  } catch (error) {
    console.error('Error in bulk delete:', error)
    return NextResponse.json(
      { error: 'Failed during bulk operation' },
      { status: 500 }
    )
  }
}
