import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { items, totalAmount, paymentMethod, notes, moneyReceived, change } = body

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'No items in sale' }, { status: 400 })
    }

    // Usar una transacción para asegurar que todo se guarde correctamente
    const result = await prisma.$transaction(async (tx) => {
      // 1. Crear la venta
      const sale = await tx.sale.create({
        data: {
          userId: session.user.id!,
          totalAmount,
          paymentMethod,
          moneyReceived: moneyReceived || null,
          change: change || null,
          notes: notes || '',
        },
      })

      // 2. Procesar cada item
      for (const item of items) {
        // Obtener el producto actual para validar stock y obtener precio de costo
        const product = await tx.product.findUnique({
          where: { id: item.id },
        })

        if (!product) {
          throw new Error(`Product ${item.id} not found`)
        }

        if (product.stockQuantity < item.quantity) {
          throw new Error(`Insufficient stock for product ${product.name}`)
        }

        // Calcular margen
        const margin = (item.price - product.costPrice) * item.quantity

        // Crear el SaleItem
        await tx.saleItem.create({
          data: {
            saleId: sale.id,
            productId: item.id,
            quantity: item.quantity,
            unitPrice: item.price,
            costPrice: product.costPrice,
            margin: margin,
          },
        })

        // 3. Actualizar stock del producto
        await tx.product.update({
          where: { id: item.id },
          data: {
            stockQuantity: {
              decrement: item.quantity,
            },
          },
        })

        // 4. Registrar movimiento de inventario
        await tx.stockMovement.create({
          data: {
            productId: item.id,
            type: 'OUT',
            quantity: item.quantity,
            reason: `Venta #${sale.id.substring(0, 8)}`,
            userId: session.user.id!,
            saleId: sale.id,
          },
        })
      }

      return sale
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    console.error('Error creating sale:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to process sale' },
      { status: 500 }
    )
  }
}

// Opcional: GET /api/sales para ver historial
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const sales = await prisma.sale.findMany({
      include: {
        items: {
          include: {
            product: true
          }
        },
        user: {
          select: {
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 20, // Solo las últimas 20 por ahora
    })

    return NextResponse.json(sales)
  } catch (error) {
    console.error('Error fetching sales:', error)
    return NextResponse.json(
      { error: 'Failed to fetch sales' },
      { status: 500 }
    )
  }
}
