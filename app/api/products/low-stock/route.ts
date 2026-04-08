import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { calcSuggestedPrice } from '@/lib/types'

// GET /api/products/low-stock - Obtener productos con stock bajo o crítico
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const allProducts = await prisma.product.findMany({
      where: {
        active: true,
      },
      include: {
        category: {
          include: {
            segment: true,
          },
        },
      },
      orderBy: {
        stockQuantity: 'asc',
      },
    })

    // Filtrar productos con stock bajo (stock <= minStock)
    const lowStockProducts = allProducts.filter(p => p.stockQuantity <= p.minStock)

    // Transformar datos al formato esperado
    const formattedProducts = lowStockProducts.map((p: any) => ({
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
      deficitQuantity: p.minStock - p.stockQuantity,
    }))

    return NextResponse.json({
      products: formattedProducts,
      count: formattedProducts.length,
    })
  } catch (error) {
    console.error('Error fetching low stock products:', error)
    return NextResponse.json(
      { error: 'Failed to fetch low stock products' },
      { status: 500 }
    )
  }
}
