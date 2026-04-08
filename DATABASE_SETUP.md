# 🎯 Guía de Configuración - Base de Datos & Prisma

## Estado Actual ✅

- ✅ **Base de datos**: Neon PostgreSQL conectada
- ✅ **Prisma**: Configurado y migrado
- ✅ **Tablas**: Creadas (`users`, `accounts`, `sessions`, `products`, `categories`, `sales`, `sale_items`, `stock_movements`)
- ✅ **TypeScript**: Sin errores

---

## 🚀 Pasos para Verificar la Conexión

### 1. Instala dependencias (si no las has instalado)
```bash
npm install
```

### 2. Levanta el servidor de desarrollo
```bash
npm run dev
```

### 3. Abre la página de prueba en tu navegador
```
http://localhost:3000/test-db
```

Deberías ver:
- ✅ **Conexión Exitosa** 
- 📊 Una lista de todas las tablas creadas
- 📋 Información de la base de datos

---

## 📝 Variables de Entorno

Todas las variables están en `.env` (no commitar).

### Obligatorias:
- `DATABASE_URL` — URL con pooler de Neon (para desarrollo)
- `DIRECT_URL` — URL directa sin pooler (para migraciones)

### Opcionales (después):
- `NEXTAUTH_SECRET` — Para autenticación
- `NEXTAUTH_URL` — URL base de la app
- `GITHUB_ID`, `GITHUB_SECRET` — Para OAuth con GitHub

---

## 📚 Modelos Disponibles

El schema Prisma incluye:

### Autenticación
- `User` — Usuarios del sistema
- `Account` — Cuentas conectadas (NextAuth)
- `Session` — Sesiones de usuario
- `VerificationToken` — Tokens de verificación

### Negocio
- `Category` — Categorías de productos
- `Product` — Productos
- `Sale` — Ventas registradas
- `SaleItem` — Items de una venta
- `StockMovement` — Movimientos de inventario

---

## 🔧 Comandos Útiles

### Crear una nueva migración
```bash
npx prisma migrate dev --name nombre_descriptivo
```

### Ver esquema en Prisma Studio (interfaz gráfica)
```bash
npx prisma studio
```

### Resetear la BD (⚠️ Borra todo)
```bash
npx prisma migrate reset
```

### Generar Prisma Client después de cambios
```bash
npx prisma generate
```

---

## 📖 Uso en Código

### Usar Prisma en una API Route
```typescript
// app/api/users/route.ts
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET() {
  const users = await prisma.user.findMany();
  return Response.json(users);
}
```

### Usar Prisma en un Hook de Cliente
```typescript
// hooks/useProducts.ts
"use client";
import { useState, useEffect } from "react";

export function useProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      const res = await fetch("/api/products");
      const data = await res.json();
      setProducts(data);
      setLoading(false);
    };

    fetchProducts();
  }, []);

  return { products, loading };
}
```

---

## 🛣️ Próximos Pasos

1. **Crear API Routes** (en `app/api/`)
   - `GET /api/products` — Listar productos
   - `POST /api/products` — Crear producto
   - `PATCH /api/products/[id]` — Actualizar
   - `DELETE /api/products/[id]` — Eliminar

2. **Reemplazar datos mock**
   - Actualizar `useProducts.ts` para usar API
   - Actualizar `useSales.ts` para registrar en BD
   - Actualizar `useCategories.ts` para obtener de BD

3. **Agregar autenticación**
   - Configurar NextAuth con Neon
   - Proteger rutas API
   - Mostrar usuario en TopBar

4. **Validación y Seguridad**
   - Agregar validaciones con Zod
   - Implementar middleware de autenticación
   - Agregar rate limiting

---

## 🆘 Troubleshooting

### Error: "Connection refused"
Verifica que las variables `DATABASE_URL` y `DIRECT_URL` sean correctas:
```bash
# En macOS/Linux
echo $DATABASE_URL
echo $DIRECT_URL

# En Windows PowerShell
echo $env:DATABASE_URL
echo $env:DIRECT_URL
```

### Error: "P1025 -  Authentication failed"
- Verifica la contraseña en Neon
- Intenta copiar nuevamente la connection string desde https://console.neon.tech

### Error: "column does not exist"
- Ejecuta `npx prisma migrate dev` para sincronizar el schema
- O usa `npx prisma migrate reset` si quieres empezar desde cero

---

## 📊 Monitoreo en Producción

En Vercel/producción:
1. Actualiza `DATABASE_URL` con la URL de Neon
2. Usa `DIRECT_URL` para migraciones automáticas
3. Habilita "Automatic migrations on deploy" en Prisma (opcional)

---

## 📖 Referencias Útiles

- [Documentación de Prisma](https://www.prisma.io/docs/)
- [Neon Console](https://console.neon.tech)
- [NextAuth.js + Prisma](https://next-auth.js.org/adapters/prisma)

---

**¡Tu conexión a la BD está lista! 🎉**

Ejecuta `npm run dev` y abre http://localhost:3000/test-db para verificar.
