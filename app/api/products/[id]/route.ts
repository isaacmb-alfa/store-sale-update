import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { calcSuggestedPrice } from '@/lib/types'

type Params = Promise<{ id: string }>

// PUT /api/products/[id] - Actualizar producto
export async function PUT(
  request: NextRequest,
  props: { params: Params }
) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await props.params
    const body = await request.json()

    // Verificar que el producto existe
    const product = await prisma.product.findUnique({
      where: { id },
      include: { category: true },
    })

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      )
    }

    // Si se actualiza la categoría, verificar que existe
    if (body.categoryId && body.categoryId !== product.categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: body.categoryId },
      })
      if (!category) {
        return NextResponse.json(
          { error: 'Category not found' },
          { status: 404 }
        )
      }
    }

    const updated = await prisma.product.update({
      where: { id },
      data: {
        name: body.name ?? product.name,
        sku: body.sku ?? product.sku,
        categoryId: body.categoryId ?? product.categoryId,
        costPrice: body.costPrice ?? product.costPrice,
        sellingPrice: body.sellingPrice ?? product.sellingPrice,
        stockQuantity: body.stockQuantity ?? product.stockQuantity,
        minStock: body.minStock ?? product.minStock,
        unit: body.unit ?? product.unit,
        active: body.active ?? product.active,
      },
      include: { category: true },
    })

    const suggestedPrice = calcSuggestedPrice(updated.costPrice, updated.category.marginPercentage)

    return NextResponse.json({
      id: updated.id,
      name: updated.name,
      sku: updated.sku || '',
      categoryId: updated.categoryId,
      categoryName: updated.category?.name || '',
      segment: updated.category?.segmentId || '',
      costPrice: updated.costPrice,
      sellingPrice: updated.sellingPrice,
      suggestedPrice,
      stockQuantity: updated.stockQuantity,
      minStock: updated.minStock,
      unit: updated.unit as string,
      active: updated.active,
      priceIsManual: false,
    })
  } catch (error) {
    console.error('Error updating product:', error)
    return NextResponse.json(
      { error: 'Failed to update product' },
      { status: 500 }
    )
  }
}

// DELETE /api/products/[id] - Eliminar producto
export async function DELETE(
  request: NextRequest,
  props: { params: Params }
) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await props.params

    // Verificar que el producto existe
    const product = await prisma.product.findUnique({
      where: { id },
    })

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      )
    }

    try {
      await prisma.product.delete({
        where: { id },
      })
      return NextResponse.json({ message: 'Product deleted successfully' })
    } catch (dbError: any) {
      // Si falla por dependencias (P2003 en Prisma), lo desactivamos
      if (dbError.code === 'P2003') {
        await prisma.product.update({
          where: { id },
          data: { active: false }
        })
        return NextResponse.json({ 
          message: 'Product deactivated (has related records)', 
          deactivated: true 
        })
      }
      throw dbError
    }
  } catch (error) {
    console.error('Error deleting product:', error)
    return NextResponse.json(
      { error: 'Failed to delete product' },
      { status: 500 }
    )
  }
}
