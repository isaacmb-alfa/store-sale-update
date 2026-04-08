import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

type Params = Promise<{ id: string }>

export async function DELETE(
  request: NextRequest,
  props: { params: Params }
) {
  try {
    const session = await auth()
    
    // Verificar que sea SUPER_ADMIN
    if (!session?.user || (session.user as any).role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'Acceso denegado. Solo Super Admin puede eliminar ventas.' },
        { status: 403 }
      )
    }

    const { id: saleId } = await props.params

    if (!saleId) {
      return NextResponse.json(
        { error: 'ID de venta requerido' },
        { status: 400 }
      )
    }

    // Usar transacción para eliminar SaleItems y Sale juntos
    const result = await prisma.$transaction(async (tx) => {
      // 1. Verificar que la venta existe
      const sale = await tx.sale.findUnique({
        where: { id: saleId },
        select: { id: true, totalAmount: true },
      })

      if (!sale) {
        throw new Error('Venta no encontrada')
      }

      // 2. Eliminar SaleItems
      await tx.saleItem.deleteMany({
        where: { saleId },
      })

      // 3. Eliminar Sale
      await tx.sale.delete({
        where: { id: saleId },
      })

      return { success: true, saleId, totalAmount: sale.totalAmount }
    })

    return NextResponse.json({
      message: 'Venta eliminada exitosamente',
      data: result,
    })
  } catch (error: any) {
    console.error('Error deleting sale:', error)

    if (error.message === 'Venta no encontrada') {
      return NextResponse.json(
        { error: 'Venta no encontrada' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Error al eliminar la venta' },
      { status: 500 }
    )
  }
}
