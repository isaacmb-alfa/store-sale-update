import { auth } from "@/auth"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api/auth (NextAuth API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - login (public login page)
     */
    "/((?!_next/static|_next/image|favicon.ico|login|api/auth).*)",
  ],
}

/**
 * Enhanced middleware wrapper combining NextAuth auth() with multi-tenant validation
 * This replaces the old middleware.ts for NextAuth v5 compatibility
 */
export default auth((req: NextRequest) => {
  const isLoggedIn = !!req.auth
  const isLoginPage = req.nextUrl.pathname.startsWith("/login")
  const isPublicRoute = ["/auth/login", "/auth/register", "/login"].some((route) =>
    req.nextUrl.pathname.startsWith(route)
  )

  // Redirect to login if not authenticated on protected routes
  if (!isLoggedIn && !isPublicRoute) {
    return NextResponse.redirect(new URL("/login", req.nextUrl))
  }

  // Redirect to home if already logged in and trying to access login
  if (isLoggedIn && isLoginPage) {
    return NextResponse.redirect(new URL("/", req.nextUrl))
  }

  // Multi-tenant validation: ensure user has tenantId assigned
  if (isLoggedIn && !isPublicRoute) {
    // @ts-ignore - tenantId should be in req.auth from JWT callback
    const tenantId = req.auth?.user?.tenantId
    const userId = req.auth?.user?.id
    const userRole = req.auth?.user?.role

    if (!tenantId) {
      // User authenticated but without tenant context
      return NextResponse.json(
        {
          error: "User does not have a tenant assigned",
        },
        { status: 403 }
      )
    }

    // Pass tenant context to request headers for API routes
    const requestHeaders = new Headers(req.headers)
    requestHeaders.set("x-tenant-id", tenantId)
    requestHeaders.set("x-user-id", userId || "")
    requestHeaders.set("x-user-role", userRole || "")

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    })
  }

  return NextResponse.next()
})
