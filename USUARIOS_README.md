# 👥 Administración de Usuarios - Guía Completa

## 📋 Contenido
1. [Descripción General](#descripción-general)
2. [Cómo Acceder](#cómo-acceder)
3. [Operaciones CRUD](#operaciones-crud)
4. [Roles y Permisos](#roles-y-permisos)
5. [API Endpoints](#api-endpoints)
6. [Seguridad](#seguridad)
7. [Solución de Problemas](#solución-de-problemas)

---

## 📄 Descripción General

La página de **Administración de Usuarios** (`/admin/usuarios`) permite al **Super Admin** gestionar todos los usuarios del sistema de forma centralizada.

### Características

✅ **CRUD Completo:**
- Crear nuevos usuarios
- Listar todos los usuarios
- Editar nombre, email, contraseña y rol
- Eliminar usuarios

✅ **Gestión de Roles:**
- SUPER_ADMIN (protegido)
- ADMIN
- ENCARGADO
- VENDEDOR

✅ **Validaciones Seguras:**
- Email único y válido
- Contraseña mínimo 8 caracteres
- Roles solo asignables desde UI
- Protección de Super Admin

✅ **Interfaz Moderna:**
- Modal para crear/editar
- Tabla responsiva
- Badges de rol con colores
- Confirmación antes de eliminar

---

## 🔐 Cómo Acceder

### Requisitos
- Estancia iniciada como usuario con rol **SUPER_ADMIN**
- El Super Admin debe existir en la base de datos

### URL
```
http://localhost:3000/admin/usuarios
```

### Crear Super Admin (Primera Vez)

Si es la primera vez que instalas el sistema:

```bash
# Opción 1: Usar script
npm run create-super-admin

# Opción 2: Usar seed (crea SUPER_ADMIN + otros usuarios prueba)
npm run prisma:setup
```

**Credenciales por defecto (seed):**
- Email: `superadmin@sweetstore.mx`
- Contraseña: ⚠️ Definida en `.env` (variable `SUPER_ADMIN_PASSWORD`)

⚠️ **Cambiar contraseña después del login inicial** (No compartir esta contraseña)

---

## 🔄 Operaciones CRUD

### 1️⃣ Crear Usuario

**Desde UI:**
1. Ir a `/admin/usuarios`
2. Clic en botón **"Nuevo Usuario"** (arriba derecha)
3. Completar formulario:
   - Nombre: requerido
   - Email: requerido, válido, único
   - Contraseña: requerido, mínimo 8 caracteres
   - Rol: seleccionar ADMIN|ENCARGADO|VENDEDOR
4. Clic en **"Crear Usuario"**

**Validaciones:**
- Email debe ser formato válido: `user@example.com`
- Email no puede estar duplicado
- Contraseña mínimo 8 caracteres
- No se pueden crear otros SUPER_ADMINs desde UI

**Ejemplo:**
```
Nombre:      Juan García
Email:       juan@tienda.com
Contraseña:  [Usar contraseña segura, mínimo 8 caracteres]
Rol:         ADMIN
```

---

### 2️⃣ Listar Usuarios

**Automático:**
Al entrar a `/admin/usuarios`, muestra tabla con:
- Foto/Avatar (generado automático)
- Nombre completo
- Email
- Rol (badge coloreado)
- Botones de acción (editar/eliminar)

**Ordenamiento:** Por defecto, ordenado alfabéticamente por rol

**Búsqueda:** (Actual) No implementada, pero puede agregarse

---

### 3️⃣ Editar Usuario

**Desde UI:**
1. En tabla, clic en botón **✏️ Lápiz**
2. Se abre modal con datos actuales
3. Modificar los campos deseados:
   - Nombre
   - Email
   - Contraseña (dejar vacío para no cambiar)
   - Rol
4. Clic en **"Guardar Cambios"**

**Validaciones al editar:**
- Email: debe ser único (excepto el actual)
- Contraseña: mínimo 8 si se proporciona
- No se puede cambiar rol de SUPER_ADMIN
- Los datos parciales se permiten (no requiere llenar todo)

**Protecciones:**
- No se puede editar al SUPER_ADMIN desde UI
- No se puede cambiarle el rol al SUPER_ADMIN

---

### 4️⃣ Eliminar Usuario

**Desde UI:**
1. En tabla, clic en botón **🗑️ Papelera**
2. Aparece diálogo de confirmación
3. Clic en **"Sí, eliminar"** para confirmar

**Protecciones:**
- No se puede eliminar al SUPER_ADMIN
- Requiere confirmación explícita
- Los datos se borran permanentemente de la BD

⚠️ **Nota:** Antes de eliminar usuario importante, haz backup:
```bash
npm run backup:db
```

---

## 👤 Roles y Permisos

### SUPER_ADMIN 🔴
**Permisos:**
- ✅ Acceso a `/admin/usuarios`
- ✅ Ver/crear/editar/eliminar usuarios
- ✅ Cambiar roles de cualquier usuario
- ✅ Acceso a todas las funciones del sistema

**Protecciones:**
- ❌ No se puede crear otro SUPER_ADMIN desde UI
- ❌ No se puede eliminar (solo en BD directa)
- ❌ No se puede cambiar su rol

**Uso:** Administración general, cambios críticos

### ADMIN 🔵
**Permisos:**
- ✅ Acceso a módulos principales
- ✅ Gestionar productos, categorías
- ✅ Ver reportes
- ✅ Gestionar inventario

**Restricciones:**
- ❌ No puede acceder a `/admin/usuarios`
- ❌ No puede crear/editar/eliminar usuarios

**Uso:** Administración operativa de la tienda

### ENCARGADO 🟡
**Permisos:**
- ✅ Acceso a inventario
- ✅ Reportes básicos
- ✅ Gestión de stock

**Restricciones:**
- ❌ No puede cambiar precios
- ❌ No puede crear categorías
- ❌ No puede acceder a usuarios

**Uso:** Supervisión de tienda

### VENDEDOR 🟢
**Permisos:**
- ✅ Acceso a módulo de ventas (POS)
- ✅ Ver inventario básico

**Restricciones:**
- ❌ Solo lectura en inventario
- ❌ Acceso limitado a reportes
- ❌ No puede editar precios ni stock

**Uso:** Operación de caja

---

## 🔌 API Endpoints

### Base URL
```
/api/admin/users
```

### Autenticación
Todos los endpoints requieren:
- Session activa (NextAuth)
- Rol: `SUPER_ADMIN`

Header (si se usan tokens):
```
Authorization: Bearer <NextAuth Token>
```

---

### GET /api/admin/users
**Lista todos los usuarios**

```bash
curl http://localhost:3000/api/admin/users
```

**Response (200):**
```json
[
  {
    "id": "user_123",
    "name": "Super Administrador",
    "email": "superadmin@sweetstore.mx",
    "role": "SUPER_ADMIN",
    "image": "https://api.dicebear.com/7.x/avataaars/svg?seed=superadmin"
  },
  {
    "id": "user_456",
    "name": "Juan García",
    "email": "juan@tienda.com",
    "role": "ADMIN",
    "image": "https://api.dicebear.com/7.x/avataaars/svg?seed=juan%40tienda.com"
  }
]
```

**Errores:**
```json
// 401 - No autenticado
{ "error": "No autenticado" }

// 403 - No es Super Admin
{ "error": "Acceso denegado. Solo el Super Admin puede gestionar usuarios." }
```

---

### POST /api/admin/users
**Crear nuevo usuario**

```bash
curl -X POST http://localhost:3000/api/admin/users \
  -H "Content-Type: application/json" \
  -d '{
    "name": "María López",
    "email": "maria@tienda.com",
    "password": "ContraseñaSegura123!",
    "role": "ENCARGADO"
  }'
```

**Body (requerido):**
```json
{
  "name": "string (requerido)",
  "email": "string (requerido, email válido, único)",
  "password": "string (requerido, mínimo 8 caracteres)",
  "role": "ADMIN|ENCARGADO|VENDEDOR (requerido)"
}
```

**Response (201):**
```json
{
  "id": "user_789",
  "name": "María López",
  "email": "maria@tienda.com",
  "role": "ENCARGADO",
  "image": "https://api.dicebear.com/7.x/avataaars/svg?seed=maria%40tienda.com"
}
```

**Errores:**
```json
// 400 - Validación fallida
{ "error": "La contraseña debe tener al menos 8 caracteres." }
{ "error": "El email no tiene un formato válido." }
{ "error": "Faltan campos requeridos: nombre, email, contraseña y rol" }

// 403 - Intenta crear SUPER_ADMIN
{ "error": "No se puede crear otro Super Admin desde la interfaz." }

// 409 - Email duplicado
{ "error": "Ya existe un usuario con ese email." }
```

---

### PATCH /api/admin/users/[id]
**Editar usuario existente**

```bash
curl -X PATCH http://localhost:3000/api/admin/users/user_123 \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Juan García Actualizado",
    "role": "ADMIN"
  }'
```

**Body (todos opcionales):**
```json
{
  "name": "string (opcional)",
  "email": "string (opcional, válido, único)",
  "password": "string (opcional, mínimo 8 caracteres si se proporciona)",
  "role": "ADMIN|ENCARGADO|VENDEDOR (opcional)"
}
```

**Response (200):**
```json
{
  "id": "user_123",
  "name": "Juan García Actualizado",
  "email": "juan@tienda.com",
  "role": "ADMIN",
  "image": "https://api.dicebear.com/7.x/avataaars/svg?seed=juan%40tienda.com"
}
```

**Errores:**
```json
// 404 - Usuario no encontrado
{ "error": "Usuario no encontrado." }

// 403 - Intenta cambiar rol de SUPER_ADMIN
{ "error": "No se puede cambiar el rol del Super Admin." }

// 409 - Email duplicado
{ "error": "Ya existe un usuario con ese email." }
```

---

### DELETE /api/admin/users/[id]
**Eliminar usuario**

```bash
curl -X DELETE http://localhost:3000/api/admin/users/user_789
```

**Response (200):**
```json
{
  "message": "Usuario eliminado correctamente."
}
```

**Errores:**
```json
// 404 - Usuario no encontrado
{ "error": "Usuario no encontrado." }

// 403 - Intenta eliminar SUPER_ADMIN
{ "error": "No se puede eliminar la cuenta Super Admin." }
```

---

## 🔐 Seguridad

### Protecciones Implementadas

✅ **Autenticación:**
- NextAuth con JWT
- Solo SUPER_ADMIN puede acceder
- Session validada en cada request

✅ **Validación de Datos:**
- Email: formato + unicidad + case-insensitive
- Contraseña: hash bcrypt (12 rounds), mínimo 8 caracteres
- Roles: solo valores permitidos (ADMIN, ENCARGADO, VENDEDOR)

✅ **Protecciones de Negocio:**
- No se puede crear otro SUPER_ADMIN desde UI
- No se puede cambiar rol del SUPER_ADMIN
- No se puede eliminar al SUPER_ADMIN
- Email único a nivel de BD (constraint)

✅ **Manejo de Errores:**
- Mensajes claros sin exponer internos del sistema
- HTTP status codes correctos (400, 401, 403, 404, 409, 500)
- Logging de errores en servidor

### Mejoras Recomendadas (Futuro)

- [ ] Rate limiting en endpoints
- [ ] Audit logging de cambios de usuarios
- [ ] Historial de login por usuario
- [ ] 2FA (Two-Factor Authentication)
- [ ] Roles granulares (RBAC)
- [ ] API keys para integración

---

## 🆘 Solución de Problemas

### "No puedo acceder a /admin/usuarios"

**Causa 1: No eres SUPER_ADMIN**
- Solución: Necesitas rol SUPER_ADMIN para ver esta página
- Verifica tu rol en TopBar (esquina superior)

**Causa 2: No iniciaste sesión**
- Solución: Ve a `/login` e inicia sesión con credenciales SUPER_ADMIN

**Causa 3: La página muestra spinner infinito**
- Solución: Refresh (F5) o reinicia servidor (Ctrl+C, npm run dev)

---

### "Error al crear usuario"

**"El email no tiene un formato válido"**
- ✅ Usa formato: `nombre@dominio.com`
- ❌ No uses: `nombre@`, `@dominio`, espacios, caracteres especiales

**"La contraseña debe tener al menos 8 caracteres"**
- ✅ Usa: `Juan123456` (8+ caracteres)
- ❌ No uses: `Juan123` (7 caracteres)

**"Ya existe un usuario con ese email"**
- ❌ Email ya está en uso
- ✅ Usa otro email diferente
- Verifica en tabla si existe

**"Faltan campos requeridos"**
- Asegúrate de llenar:
  - ✅ Nombre
  - ✅ Email
  - ✅ Contraseña
  - ✅ Rol

---

### "No puedo editar un usuario"

**"No se puede cambiar el rol del Super Admin"**
- El SUPER_ADMIN no se puede editar desde UI (por seguridad)
- Si necesitas cambiar el SUPER_ADMIN, edita directamente en BD

**Email duplicado después de cambiar**
- Otro usuario ya usa ese nuevo email
- Elige un email diferente

---

### "No puedo eliminar un usuario"

**"No se puede eliminar la cuenta Super Admin"**
- El SUPER_ADMIN no se puede eliminar desde UI
- Si necesitas eliminar el SUPER_ADMIN actual, edita en BD

**Confirmación no aparece**
- Asegúrate de hacer clic en el botón papelera 🗑️
- Confirma el diálogo que aparecerá

---

## 📊 Base de Datos

### Tabla Usuarios

```sql
CREATE TABLE users (
  id        STRING PRIMARY KEY,
  name      STRING,
  email     STRING UNIQUE,
  password  STRING,      -- bcrypt hash
  role      ENUM,        -- SUPER_ADMIN|ADMIN|ENCARGADO|VENDEDOR
  image     STRING,
  emailVerified TIMESTAMP,
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW()
);
```

### Enum Role

```prisma
enum Role {
  SUPER_ADMIN
  ADMIN
  ENCARGADO
  VENDEDOR
}
```

---

## 📝 Ejemplos de Uso

### Crear estructura completa de usuarios

```bash
# 1. Crear Super Admin
npm run create-super-admin

# 2. Login con Super Admin
# Ir a /login
# Email: superadmin@sweetstore.mx
# Contraseña: Sw33tSt0r3!2024$uper#Adm1n

# 3. Ir a /admin/usuarios

# 4. Crear nuevos usuarios (Admin, Encargado, Vendedor)
# Nombre: Gerente Tienda
# Email: gerente@tienda.com
# Contraseña: Gerente123456
# Rol: ADMIN

# Nombre: Supervisor Turno
# Email: supervisor@tienda.com
# Contraseña: Supervisor123
# Rol: ENCARGADO

# Nombre: Cajero Principal
# Email: cajero@tienda.com
# Contraseña: Cajero123456
# Rol: VENDEDOR
```

### Hacer backup antes de cambios

```bash
# Backup completo
npm run backup:db

# Lista de backups
npm run backups:list

# Restaurar si algo falla
npm run restore:db -- --backup 2026-03-30_00-03-20
```

---

## 📞 Contacto / Soporte

Si encuentras problemas:

1. **Revisa Logs del Servidor:**
   ```bash
   # Terminal donde corre npm run dev
   # Busca mensajes rojo o error
   ```

2. **Consola del Navegador (F12):**
   ```
   F12 → Pestaña Console
   Busca errores en rojo
   ```

3. **Reinicia Servidor:**
   ```bash
   Ctrl+C (detener servidor)
   npm run dev (reiniciar)
   ```

4. **Restaura desde Backup:**
   ```bash
   npm run backups:list
   npm run restore:db -- --backup <timestamp>
   ```

---

**Versión:** 1.0  
**Última Actualización:** Marzo 30, 2026  
**Estado:** ✅ Funcional  
**Próximas Mejoras:** Rate limiting, Audit logging, 2FA
