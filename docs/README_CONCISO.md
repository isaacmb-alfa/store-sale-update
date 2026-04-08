# Sweet Store Manager UI — Resumen rápido

Propósito: Interfaz administrativa y POS para gestionar productos, categorías, segmentos, precios, ventas y reportes.

Puntos clave:
- Framework: Next.js (App Router).  
- Auth: NextAuth v5 con Google + Credentials (adapter Prisma).  
- DB: PostgreSQL (Neon) + Prisma.  

Cómo ejecutar (local):

1. Clonar el repo e instalar dependencias:

```bash
npm install
```

2. Añadir variables de entorno (usar `.env.local`, no subirlas al repo). Usar `.env.example` como referencia. Variables críticas: `DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`.

3. Generar Prisma y poblar datos de desarrollo (opcional):

```bash
npm run prisma:generate
npm run prisma:seed
```

4. Levantar entorno de desarrollo:

```bash
npm run dev
```

Ruta de login: `/login`  
Endpoint auth: `app/api/auth/[...nextauth]/route.ts`

Riesgos críticos:
- `backups/` contiene dumps JSON con datos sensibles → eliminar de repo y rotar secretos.  
- Endpoints de seed/diag pueden estar expuestos → deshabilitar en producción.  
- Revisar autorización por rol en endpoints que modifican/eliminan datos.

Contacto/seguimiento: confirmar si quieres que aplique las correcciones críticas (mover backups a `.gitignore`, deshabilitar seeds y añadir checks de rol).