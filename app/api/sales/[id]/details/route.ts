import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    
    const sale = await prisma.sale.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true, email: true, role: true }
        },
        items: {
          include: {
            product: {
              select: { id: true, name: true, sku: true }
            }
          }
        }
      }
    })

    if (!sale) {
      return NextResponse.json({ error: 'Sale not found' }, { status: 404 })
    }

    // Calcular cambio si es necesario (no se guarda en BD, se calcula desde efectivo)
    // Por ahora solo retornamos los datos de la venta
    
    return NextResponse.json({
      sale: {
        id: sale.id,
        totalAmount: sale.totalAmount,
        paymentMethod: sale.paymentMethod,
        moneyReceived: sale.moneyReceived,
        change: sale.change,
        notes: sale.notes || '',
        createdAt: sale.createdAt,
        user: sale.user,
        items: sale.items.map(item => ({
          id: item.id,
          productId: item.productId,
          productName: item.product.name,
          productSku: item.product.sku,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          costPrice: item.costPrice,
          subtotal: item.unitPrice * item.quantity,
          margin: item.margin,
          marginPercent: (item.margin / (item.unitPrice * item.quantity)) * 100
        })),
        summary: {
          itemsCount: sale.items.length,
          totalItems: sale.items.reduce((sum, i) => sum + i.quantity, 0),
          totalCost: sale.items.reduce((sum, i) => sum + i.costPrice * i.quantity, 0),
          totalMargin: sale.items.reduce((sum, i) => sum + i.margin, 0),
          totalMarginPercent: (sale.items.reduce((sum, i) => sum + i.margin, 0) / sale.totalAmount) * 100
        }
      }
    })
  } catch (error) {
    console.error('Error fetching sale details:', error)
    return NextResponse.json(
      { error: 'Failed to fetch sale details' },
      { status: 500 }
    )
  }
}
