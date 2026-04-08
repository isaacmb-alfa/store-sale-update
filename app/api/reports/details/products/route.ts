import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { startOfDay, subDays } from 'date-fns'

// Zona horaria de México (UTC-6)
const TIMEZONE_OFFSET_MS = 6 * 60 * 60 * 1000

function convertLocalToUTC(localDate: Date): Date {
  return new Date(localDate.getTime() + TIMEZONE_OFFSET_MS)
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const now = new Date()
    const localNow = new Date(now.getTime() - TIMEZONE_OFFSET_MS)
    const defaultStartDate = convertLocalToUTC(startOfDay(subDays(localNow, 30)))

    const saleItems = await prisma.saleItem.findMany({
      where: {
        sale: {
          createdAt: {
            gte: defaultStartDate
          }
        }
      },
      include: {
        product: { select: { id: true, name: true, sku: true } }
      }
    })

    // Grouping items by product
    const productSummaryMap = new Map()

    saleItems.forEach((item) => {
      const pId = item.productId
      const current = productSummaryMap.get(pId) || {
        id: pId,
        name: item.product.name,
        sku: item.product.sku,
        quantitySold: 0,
        revenue: 0,
        marginTotal: 0
      }

      productSummaryMap.set(pId, {
        ...current,
        quantitySold: current.quantitySold + item.quantity,
        revenue: current.revenue + (item.unitPrice * item.quantity),
        marginTotal: current.marginTotal + (item.margin * item.quantity)
      })
    })

    const products = Array.from(productSummaryMap.values()).sort((a, b) => b.quantitySold - a.quantitySold)

    return NextResponse.json({ products })

  } catch (error) {
    console.error('Error fetching products summary:', error)
    return NextResponse.json({ error: 'Failed to fetch products summary' }, { status: 500 })
  }
}
