import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { startOfDay, endOfDay, subDays, format, subMonths, startOfMonth } from 'date-fns'
import { es } from 'date-fns/locale'

// Zona horaria de México (UTC-6)
const TIMEZONE_OFFSET_MS = 6 * 60 * 60 * 1000

function convertUTCToLocalDate(utcDate: Date): Date {
  return new Date(utcDate.getTime() - TIMEZONE_OFFSET_MS)
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Obtener la hora actual en la zona horaria local
    const now = new Date()
    const localNow = convertUTCToLocalDate(now)
    const localToday = startOfDay(localNow)
    const localYesterday = startOfDay(subDays(localNow, 1))
    
    // 1. Métricas generales hoy vs ayer
    // Obtener todas las ventas de los últimos 2 días y filtrar en JavaScript
    const recentSales = await prisma.sale.findMany({
      where: { createdAt: { gte: new Date(localYesterday.getTime() + TIMEZONE_OFFSET_MS) } },
      select: { totalAmount: true, createdAt: true }
    })

    const todaySalesData = recentSales.filter(sale => {
      const localDate = convertUTCToLocalDate(sale.createdAt)
      return startOfDay(localDate).getTime() === localToday.getTime()
    })

    const yesterdaySalesData = recentSales.filter(sale => {
      const localDate = convertUTCToLocalDate(sale.createdAt)
      return startOfDay(localDate).getTime() === localYesterday.getTime()
    })

    const todaySales = {
      _sum: { totalAmount: todaySalesData.reduce((sum, s) => sum + s.totalAmount, 0) },
      _count: { id: todaySalesData.length }
    }

    const yesterdaySales = {
      _sum: { totalAmount: yesterdaySalesData.reduce((sum, s) => sum + s.totalAmount, 0) },
      _count: { id: yesterdaySalesData.length }
    }

    // 2. Ventas últimos 7 días con totales por día
    const sevenDaysAgoUTC = new Date(startOfDay(subDays(localNow, 6)).getTime() + TIMEZONE_OFFSET_MS)
    
    const salesHistory = await prisma.sale.findMany({
      where: { createdAt: { gte: sevenDaysAgoUTC } },
      select: { totalAmount: true, createdAt: true },
      orderBy: { createdAt: 'asc' }
    })

    // Agrupar por día usando zona horaria local
    const dailySalesMap = new Map();
    salesHistory.forEach(sale => {
      const localDate = convertUTCToLocalDate(sale.createdAt)
      const dateKey = format(localDate, 'yyyy-MM-dd')
      dailySalesMap.set(dateKey, (dailySalesMap.get(dateKey) || 0) + sale.totalAmount)
    })

    const chartData = Array.from({ length: 7 }).map((_, i) => {
      const date = subDays(localNow, 6 - i)
      const dateKey = format(date, 'yyyy-MM-dd')
      const label = format(date, 'EEE d', { locale: es })
      return {
        name: label,
        total: dailySalesMap.get(dateKey) || 0
      }
    })

    // 3. Ventas por Segmento
    const saleItems = await prisma.saleItem.findMany({
      include: {
        product: {
          include: {
            category: {
              include: {
                segment: true
              }
            }
          }
        }
      }
    })

    const segmentMap = new Map();
    saleItems.forEach(item => {
      const segmentName = item.product.category.segment.name;
      segmentMap.set(segmentName, (segmentMap.get(segmentName) || 0) + (item.unitPrice * item.quantity))
    })

    const segmentData = Array.from(segmentMap.entries()).map(([name, value]) => ({
      name,
      value: parseFloat(value.toFixed(2))
    })).sort((a, b) => b.value - a.value)

    // 4. Top 5 productos más vendidos
    const productSalesMap = new Map();
    saleItems.forEach(item => {
      const productName = item.product.name;
      const current = productSalesMap.get(productName) || { qty: 0, revenue: 0 }
      productSalesMap.set(productName, {
        qty: current.qty + item.quantity,
        revenue: current.revenue + (item.unitPrice * item.quantity)
      })
    })

    const topProducts = Array.from(productSalesMap.entries())
      .map(([name, info]) => ({
        name,
        quantity: info.qty,
        revenue: info.revenue
      }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5)

    // 5. Inventario crítico (bajo stock)
    const lowStockCount = await prisma.product.count({
      where: {
        stockQuantity: {
          lte: prisma.product.fields.minStock
        },
        active: true
      }
    })

    const totalProductsCount = await prisma.product.count({
      where: { active: true }
    })

    return NextResponse.json({
      summary: {
        todayTotal: todaySales._sum.totalAmount || 0,
        todayCount: todaySales._count.id || 0,
        yesterdayTotal: yesterdaySales._sum.totalAmount || 0,
        diff: (todaySales._sum.totalAmount || 0) - (yesterdaySales._sum.totalAmount || 0),
        lowStockAlerts: lowStockCount,
        totalProducts: totalProductsCount
      },
      chartData,
      segmentData,
      topProducts
    })

  } catch (error) {
    console.error('Error in reports API:', error)
    return NextResponse.json({ error: 'Failed to fetch report data' }, { status: 500 })
  }
}
