import NextAuth, { type DefaultSession } from "next-auth"
import Google from "next-auth/providers/google"
import CredentialsProvider from "next-auth/providers/credentials"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      role: string
      tenantId: string
    } & DefaultSession["user"]
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    Google,
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const emailLower = (credentials.email as string).toLowerCase().trim()
        console.log(`[AUTH] Intento de login para: ${emailLower}`)

        const user = await prisma.user.findUnique({
          where: { email: emailLower },
          include: { tenant: true },
        })

        if (!user) {
          console.log(`[AUTH] Usuario no encontrado: ${emailLower}`)
          return null
        }

        if (!user.password) {
          console.log(`[AUTH] Usuario sin contraseña: ${emailLower}`)
          return null
        }

        const passwordMatch = await bcrypt.compare(
          credentials.password as string,
          user.password
        )

        if (!passwordMatch) {
          console.log(`[AUTH] Contraseña incorrecta para: ${emailLower}`)
          return null
        }

        console.log(`[AUTH] Login exitoso: ${emailLower} (Rol: ${user.role}, Tenant: ${user.tenantId})`)

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role || "USER",
          tenantId: user.tenantId,
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id
        // @ts-ignore
        token.role = user.role
        // @ts-ignore
        token.tenantId = user.tenantId
      }
      return token
    },
    session({ session, token }) {
      if (session.user && token) {
        session.user.id = token.id as string
        session.user.role = token.role as string
        session.user.tenantId = token.tenantId as string
      }
      return session
    },
  },
})
