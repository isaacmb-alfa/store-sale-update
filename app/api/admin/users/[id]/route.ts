import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

const ROLE_HIERARCHY: Record<string, number> = {
  SUPER_ADMIN: 4,
  ADMIN: 3,
  ENCARGADO: 2,
  VENDEDOR: 1,
}

async function requireAdmin() {
  const session = await auth()
  if (!session?.user) {
    return { error: NextResponse.json({ error: 'No autenticado' }, { status: 401 }) }
  }
  const userRole = session.user.role || 'VENDEDOR'
  if (userRole !== 'SUPER_ADMIN' && userRole !== 'ADMIN') {
    return { error: NextResponse.json({ error: 'Acceso denegado.' }, { status: 403 }) }
  }
  return { session, userRole }
}

function canEdit(requesterRole: string, targetRole: string): boolean {
  const requesterHierarchy = ROLE_HIERARCHY[requesterRole] || 0
  const targetHierarchy = ROLE_HIERARCHY[targetRole] || 0
  return requesterHierarchy > targetHierarchy
}

function getAllowedRoles(requesterRole: string): string[] {
  const hierarchy = ROLE_HIERARCHY[requesterRole] || 0
  if (hierarchy >= 4) return ['ADMIN', 'ENCARGADO', 'VENDEDOR']
  if (hierarchy >= 3) return ['ENCARGADO', 'VENDEDOR']
  return []
}

// PATCH /api/admin/users/[id] — Editar nombre, email, contraseña y/o rol
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const check = await requireAdmin()
  if (check.error) return check.error

  const { userRole: currentUserRole } = check

  try {
    const { id } = params
    const body = await request.json()
    const { name, email, role, password } = body

    const user = await prisma.user.findUnique({ where: { id } })
    if (!user) {
      return NextResponse.json({ error: 'Usuario no encontrado.' }, { status: 404 })
    }

    if (!canEdit(currentUserRole, user.role)) {
      return NextResponse.json({ error: 'No tienes permiso para editar este usuario.' }, { status: 403 })
    }

    if (role && !getAllowedRoles(currentUserRole).includes(role)) {
      return NextResponse.json({ error: `No tienes permiso para asignar el rol ${role}.` }, { status: 403 })
    }

    if (user.role === 'SUPER_ADMIN' && role && role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'No se puede cambiar el rol del Super Admin.' }, { status: 403 })
    }

    const updateData: Record<string, unknown> = {}
    if (name) updateData.name = name
    if (email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(email)) {
        return NextResponse.json({ error: 'El email no tiene un formato válido.' }, { status: 400 })
      }
      const emailLower = email.toLowerCase()
      if (emailLower !== user.email?.toLowerCase()) {
        const existingEmail = await prisma.user.findUnique({ where: { email: emailLower } })
        if (existingEmail) {
          return NextResponse.json({ error: 'Ya existe un usuario con ese email.' }, { status: 409 })
        }
      }
      updateData.email = email
    }
    if (role) updateData.role = role
    if (password) {
      if (password.length < 8) {
        return NextResponse.json({ error: 'La contraseña debe tener al menos 8 caracteres.' }, { status: 400 })
      }
      updateData.password = await bcrypt.hash(password, 12)
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: { id: true, name: true, email: true, role: true, image: true },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('[PATCH /api/admin/users/[id]]', error)
    return NextResponse.json({ error: 'Error al actualizar el usuario' }, { status: 500 })
  }
}

// DELETE /api/admin/users/[id] — Eliminar usuario
export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  const check = await requireAdmin()
  if (check.error) return check.error

  const { userRole: currentUserRole } = check

  try {
    const { id } = params

    const user = await prisma.user.findUnique({ where: { id } })
    if (!user) {
      return NextResponse.json({ error: 'Usuario no encontrado.' }, { status: 404 })
    }

    if (!canEdit(currentUserRole, user.role)) {
      return NextResponse.json({ error: 'No tienes permiso para eliminar este usuario.' }, { status: 403 })
    }

    if (user.role === 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'No se puede eliminar la cuenta Super Admin.' }, { status: 403 })
    }

    await prisma.user.delete({ where: { id } })

    return NextResponse.json({ message: 'Usuario eliminado correctamente.' })
  } catch (error) {
    console.error('[DELETE /api/admin/users/[id]]', error)
    return NextResponse.json({ error: 'Error al eliminar el usuario' }, { status: 500 })
  }
}
