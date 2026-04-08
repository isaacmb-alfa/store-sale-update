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

    const movements = await prisma.stockMovement.findMany({
      where: {
        createdAt: {
          gte: defaultStartDate
        }
      },
      include: {
        product: {
          select: { name: true, sku: true, unit: true }
        },
        user: {
          select: { name: true, email: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ movements })

  } catch (error) {
    console.error('Error fetching stock movements:', error)
    return NextResponse.json({ error: 'Failed to fetch stock movements' }, { status: 500 })
  }
}
