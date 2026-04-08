import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { startOfDay, subDays, parseISO } from 'date-fns'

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

    // Obtener parámetros de filtro
    const { searchParams } = new URL(request.url)
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')
    const productId = searchParams.get('productId')

    // Determinar rango de fechas (considerando zona horaria)
    const now = new Date()
    const localNow = new Date(now.getTime() - TIMEZONE_OFFSET_MS)
    
    let startDate = convertLocalToUTC(startOfDay(subDays(localNow, 30)))
    let endDate = now

    if (dateFrom) {
      startDate = convertLocalToUTC(startOfDay(parseISO(dateFrom)))
    }

    if (dateTo) {
      const localEndDate = new Date(parseISO(dateTo))
      localEndDate.setHours(23, 59, 59, 999)
      endDate = convertLocalToUTC(localEndDate)
    }

    // Construir where clause
    const whereClause: any = {
      createdAt: {
        gte: startDate,
        lte: endDate,
      },
    }

    // Filtrar por producto si se proporciona
    if (productId) {
      whereClause.items = {
        some: {
          productId: productId,
        },
      }
    }

    const sales = await prisma.sale.findMany({
      where: whereClause,
      include: {
        user: {
          select: { name: true, email: true },
        },
        items: {
          include: {
            product: {
              select: { id: true, name: true },
            },
          },
        },
        _count: {
          select: { items: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ 
      sales,
      filter: {
        dateFrom: dateFrom || null,
        dateTo: dateTo || null,
        productId: productId || null,
      }
    })

  } catch (error) {
    console.error('Error fetching detailed sales:', error)
    return NextResponse.json({ error: 'Failed to fetch sales' }, { status: 500 })
  }
}
