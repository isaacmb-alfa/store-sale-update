import { PrismaClient } from "@prisma/client";

// Cliente Prisma para desarrollo local (PostgreSQL)
// Este archivo replica el cliente cloud pero apunta a BD local
// Se usa principalmente en scripts de seeding y testing

const globalForPrisma = global as unknown as { prismaLocal: PrismaClient };

export const prismaLocal =
  globalForPrisma.prismaLocal ||
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production")
  globalForPrisma.prismaLocal = prismaLocal;
