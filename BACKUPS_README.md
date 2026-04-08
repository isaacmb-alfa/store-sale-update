# 📦 Guía de Backups

## ¿Qué son los Backups?

Los backups son **copias de todas las tablas importantes** de la base de datos en formato JSON. Sirven como **red de seguridad** si algo sale mal durante cambios o migraciones.

---

## 🎯 Tablas Protegidas

### ✅ Tablas que se Backupean

| Tabla | Descripción | Criticidad |
|-------|-------------|------------|
| `segments` | Segmentación de productos | 🔴 Crítica |
| `categories` | Categorías con márgenes | 🔴 Crítica |
| `products` | ~30 productos cargados | 🔴 Crítica |
| `sales` | Historial de ventas | 🟠 Alta |
| `sale_items` | Detalles de cada venta | 🟠 Alta |
| `stock_movements` | Movimientos de inventario | 🟠 Alta |
| `price_lists` | Listas de precios | 🟡 Media |
| `users` | Usuarios del sistema | 🟢 Baja |
| `accounts` | Cuentas NextAuth | 🟢 Baja |
| `sessions` | Sesiones activas | 🟢 Baja |
| `verification_tokens` | Tokens de verificación | 🟢 Baja |

---

## 🚀 Comandos

### 1️⃣ Crear un Backup

```bash
npm run backup:db
```

**Qué hace:**
- Exporta TODAS las tablas a `/backups/{timestamp}/`
- Crea un `backup-manifest.json` con metadatos
- Muestra resumen de registros por tabla

**Ejemplo de salida:**
```
💾 ================================
   Iniciando Backup de BD
💾 ================================
📁 Destino: /backups/2026-03-29_14-30-15

⏳ Backupeando segments... ✅ (5 registros)
⏳ Backupeando categories... ✅ (6 registros)
⏳ Backupeando products... ✅ (30 registros)
...

📊 Resumen:
   Timestamp: 2026-03-29_14-30-15
   Tablas: 11
   - segments: 5 registros
   - categories: 6 registros
   - products: 30 registros
   ...
   Total: 150 registros

✅ Para restaurar ejecuta:
   npm run restore:db -- --backup 2026-03-29_14-30-15
```

---

### 2️⃣ Listar Backups Disponibles

```bash
npm run backups:list
```

**Qué hace:**
- Muestra todos los backups creados
- Fecha y cantidad de registros en cada uno
- Comando para restaurar cada backup

**Ejemplo de salida:**
```
📋 ================================
   Backups Disponibles
📋 ================================

1. 2026-03-29_14-30-15
   📅 Fecha: 3/29/2026, 2:30:15 PM
   📊 Tablas: 11
   📝 Total: 150 registros
   └─ products: 30, categories: 6, segments: 5, users: 4, sales: 8

2. 2026-03-29_13-45-22
   📅 Fecha: 3/29/2026, 1:45:22 PM
   📊 Tablas: 11
   📝 Total: 150 registros
   └─ products: 30, categories: 6, segments: 5, users: 4, sales: 12

Para restaurar un backup ejecuta:
   npm run restore:db -- --backup <timestamp>

Ejemplo:
   npm run restore:db -- --backup 2026-03-29_14-30-15
```

---

### 3️⃣ Restaurar desde un Backup

```bash
# Restaurar TODO
npm run restore:db -- --backup 2026-03-29_14-30-15

# Restaurar solo algunas tablas
npm run restore:db -- --backup 2026-03-29_14-30-15 --tables products,categories,segments

# Simular (ver qué haría sin ejecutar)
npm run restore:db -- --backup 2026-03-29_14-30-15 --dry-run

# Skip confirmación (¡peligroso!)
npm run restore:db -- --backup 2026-03-29_14-30-15 --force
```

**⚠️ ADVERTENCIA:** La restauración **BORRA** todos los datos actuales de las tablas y los reemplaza con los del backup. Siempre pide confirmación (a menos que uses `--force`).

---

## 📁 Estructura de Carpeta

```
/backups/
├── 2026-03-29_14-30-15/          ← Timestamp (año-mes-día_hora-min-seg)
│   ├── segments.json             ← Contiene 5 registros
│   ├── categories.json           ← Contiene 6 registros
│   ├── products.json             ← Contiene 30 registros
│   ├── sales.json
│   ├── sale_items.json
│   ├── stock_movements.json
│   ├── price_lists.json
│   ├── users.json
│   ├── accounts.json
│   ├── sessions.json
│   ├── verification_tokens.json
│   └── backup-manifest.json      ← Metadatos del backup
│
├── 2026-03-29_13-45-22/          ← Otro backup anterior
│   └── ... (misma estructura)
│
└── README.md                      ← Este archivo
```

---

## 💾 Ejemplo Práctico: Proteger Datos antes de Cambios

### Escenario: Estamos implementando Administración de Usuarios

1. **Antes de empezar:**
   ```bash
   npm run backup:db
   # ✅ Backup creado: 2026-03-29_14-30-15
   ```

2. **Trabajamos tranquilamente** en cambios de usuarios / migraciones / etc

3. **Si algo sale mal:**
   ```bash
   npm run restore:db -- --backup 2026-03-29_14-30-15
   # ✅ Restaurados todos los datos al estado anterior
   ```

---

## ⚙️ Detalles Técnicos

### ¿Dónde se guardan?
- Carpeta: `/backups/` (en la raíz del proyecto)
- Excluida de git: `.gitignore` contiene `/backups/`
- NO versionada: Son archivos grandes + datos sensibles

### ¿Qué información contienen?
- **JSONs**: Datos completos de cada tabla (incluyendo hashes de contraseñas)
- **Manifest**: 
  - Timestamp exacto
  - Cantidad de registros por tabla
  - Base de datos (para verificación)

### ¿Qué no se respaldan?
- ❌ Blobs/archivos grandes
- ❌ Logs de base de datos
- ❌ Conexiones activas
- ❌ Índices (se recrean automáticamente)

---

## 🔐 Consideraciones de Seguridad

### ✅ Lo que SÍ hacemos
- Exportar **todas las tablas** (tranquilidad total)
- Guardar en carpeta **local** (no en git)
- Crear **manifest** con metadatos
- Ofrecer **restauración selectiva** (solo lo que necesites)

### ❌ Lo que NO hacemos
- ❌ NO comprimimos / encriptamos (son JSON legibles)
- ❌ NO los versionamos en git
- ❌ NO hacemos backup automático (manual, cuando TÚ lo decidas)
- ❌ NO exponemos credenciales en el manifest

### 🔒 Proteger tus Backups
Si tienes datos muy sensibles:
1. Guarda los backups en carpeta separada (fuera del proyecto)
2. Encripta con herramientas como `7zip` + contraseña
3. Nunca subas `/backups/` a repositorios

---

## 🆘 Solución de Problemas

### Problema: "Backup no encontrado"
```
npm run restore:db -- --backup 2026-03-29_14-30-15
❌ Backup no encontrado: /backups/2026-03-29_14-30-15
```

**Solución:**
```bash
# Listar backups disponibles
npm run backups:list

# Usar el timestamp correcto
npm run restore:db -- --backup 2026-03-29_13-45-22
```

---

### Problema: "Error de permisos" al escribir JSON
```
❌ Error: EACCES: permission denied
```

**Solución:**
- En Windows: ejecuta terminal como administrador
- En Mac/Linux: `sudo npm run backup:db`

---

### Problema: Restauración dice "0 registros"
```
⏳ Restaurando products... [DRY-RUN] Restauraría 0 registros
```

**Causa:** Probablemente usaste `--dry-run`

**Solución:** Ejecuta SIN `--dry-run`:
```bash
npm run restore:db -- --backup 2026-03-29_14-30-15
```

---

## 📚 Referencia Rápida

```bash
# Crear backup
npm run backup:db

# Listar
npm run backups:list

# Restaurar todo
npm run restore:db -- --backup 2026-03-29_14-30-15

# Restaurar solo productos y categorías
npm run restore:db -- --backup 2026-03-29_14-30-15 --tables products,categories

# Simular
npm run restore:db -- --backup 2026-03-29_14-30-15 --dry-run
```

---

## ✨ Best Practices

1. **Backup ANTES de cambios grandes**
   ```bash
   npm run backup:db
   # (luego implementar nueva feature)
   ```

2. **Listar antes de restaurar**
   ```bash
   npm run backups:list
   # (ver qué timestamps hay disponibles)
   ```

3. **Probar con --dry-run primero**
   ```bash
   npm run restore:db -- --backup XYZ --dry-run
   # (ver qué haría sin ejecutar)
   ```

4. **Documentar cambios importantes**
   - Si hiciste cambios significativos
   - Agrega nota en este archivo
   - Para futura referencia

---

## 📞 Preguntas Frecuentes

**P: ¿Cuánto espacio ocupa un backup?**
R: ~50-100 KB por backup (son JSONs sin comprimir). Con 10 backups = ~1 MB.

**P: ¿Puedo restaurar solo la tabla "products"?**
R: Sí! Usa `--tables products`

**P: ¿Se restauran también los users?**
R: Sí, por defecto. Para excluirlos: `--tables products,categories,segments`

**P: ¿Qué pasa si restauro accidentalmente?**
R: Nada, puedes restaurar desde otro backup. Siempre hay versiones anteriores.

**P: ¿Necesito hacer backup antes de cada cambio?**
R: Solo antes de cambios que afecten BD (migraciones, scripts, etc). No necesitas después de cada pequeña edición.

---

**Versión**: 1.0  
**Última Actualización**: Marzo 29, 2026  
**Creado para**: Proteger datos durante implementación de usuarios
