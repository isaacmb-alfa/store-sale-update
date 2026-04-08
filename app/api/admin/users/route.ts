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
    return { error: NextResponse.json({ error: 'Acceso denegado. Solo el Super Admin y Admin pueden gestionar usuarios.' }, { status: 403 }) }
  }
  return { session, userRole }
}

function getAllowedRoles(requesterRole: string): string[] {
  const hierarchy = ROLE_HIERARCHY[requesterRole] || 0
  if (hierarchy >= 4) return ['ADMIN', 'ENCARGADO', 'VENDEDOR'] // SUPER_ADMIN
  if (hierarchy >= 3) return ['ENCARGADO', 'VENDEDOR'] // ADMIN
  return []
}

// GET /api/admin/users — Lista todos los usuarios
export async function GET() {
  const check = await requireAdmin()
  if (check.error) return check.error

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      image: true,
      emailVerified: true,
    },
    orderBy: { role: 'asc' },
  })

  return NextResponse.json(users)
}

// POST /api/admin/users — Crear nuevo usuario
export async function POST(request: NextRequest) {
  const check = await requireAdmin()
  if (check.error) return check.error

  const { userRole } = check

  try {
    const body = await request.json()
    const { name, email, password, role } = body

    if (!name || !email || !password || !role) {
      return NextResponse.json({ error: 'Faltan campos requeridos: nombre, email, contraseña y rol' }, { status: 400 })
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'El email no tiene un formato válido.' }, { status: 400 })
    }

    const allowedRoles = getAllowedRoles(userRole)
    if (!allowedRoles.includes(role)) {
      return NextResponse.json({ error: `No tienes permiso para crear usuarios con el rol ${role}. Roles permitidos: ${allowedRoles.join(', ')}` }, { status: 403 })
    }

    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } })
    if (existing) {
      return NextResponse.json({ error: 'Ya existe un usuario con ese email.' }, { status: 409 })
    }

    if (password.length < 8) {
      return NextResponse.json({ error: 'La contraseña debe tener al menos 8 caracteres.' }, { status: 400 })
    }

    const hashedPassword = await bcrypt.hash(password, 12)

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role,
        image: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(email)}`,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        image: true,
      },
    })

    return NextResponse.json(user, { status: 201 })
  } catch (error) {
    console.error('[POST /api/admin/users]', error)
    return NextResponse.json({ error: 'Error al crear el usuario' }, { status: 500 })
  }
}
