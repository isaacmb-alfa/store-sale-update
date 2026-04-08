# Guía de Prueba - Generación Automática de SKU

## 🎯 Funcionalidad Implementada

El sistema ahora **genera automáticamente códigos SKU** basados en las primeras 3 letras del nombre del producto, con validación de duplicados.

### Características

✅ **Auto-generación**: Al escribir el nombre, el SKU se genera automáticamente  
✅ **Secuencial**: Número autoincremental (001, 002, 003...)  
✅ **Editable**: Puedes modificar manualmente el SKU si lo prefieres  
✅ **Validación**: No permite guardar SKUs duplicados  
✅ **Inteligente**: Al editar un producto, no valida contra su propio SKU  

---

## 🧪 Cómo Probar

### Caso 1: Auto-generación Básica
1. Ve a **Inventario** → **Nuevo Producto**
2. Escribe el nombre: `"Chocolate Oscuro"`
3. Observa que el SKU se completa automáticamente con `CHO-` seguido de un número
4. El campo SKU dice "Código SKU" sin indicaciones de edición manual
5. Guarda el producto

**Resultado esperado**: El producto se crea con un SKU como `CHO-001`

---

### Caso 2: Múltiples Productos del Mismo Tipo
1. Crea un segundo producto con nombre `"Chocolate con Almendras"`
2. Observa que el SKU se genera como `CHO-002` (incrementa automáticamente)
3. Crea un tercero `"Chocolate Blanco"`
4. Verifica que sea `CHO-003`

**Resultado esperado**: Cada nuevo producto con el mismo prefijo incrementa el número

---

### Caso 3: Edición Manual del SKU
1. Crea un producto `"Caramelo Rojo"`
2. El SKU se genera como `CAR-001`
3. **Modifica manualmente** el SKU a `CANDY-RED-001`
4. Observa que aparece la etiqueta **"Editado manualmente"** junto al campo SKU
5. Cambia el nombre a `"Caramelo Dulce"` pero nota que el SKU NO se auto-genera (se mantiene `CANDY-RED-001`)

**Resultado esperado**: Una vez editado manualmente, el SKU no se reemplaza al cambiar el nombre

---

### Caso 4: Validación de Duplicados
1. Intenta crear un producto con el mismo SKU que ya existe
2. El campo SKU se pone con borde rojo
3. Aparece el mensaje: `"El SKU ... ya existe. Por favor, usa otro."`
4. El botón **"Guardar"** o **"Crear Producto"** está deshabilitado

**Resultado esperado**: No permite guardar SKUs duplicados

---

### Caso 5: Edición de Producto Existente
1. Va a **Inventario** → **Editar** un producto que ya existe
2. El SKU actual se muestra (ej: `CHO-001`)
3. Puedes cambiar el nombre del producto
4. El SKU NO se auto-genera (porque estás editando)
5. Podrías cambiar manualmente el SKU si quisieras
6. Al guardar, valida que no sea duplicado (pero permite el SKU actual del producto)

**Resultado esperado**: Al editar, el SKU se mantiene a menos que lo cambies manualmente

---

## 🔧 Implementación Técnica

### Funciones en `lib/utils.ts`

```typescript
// Genera automáticamente un SKU
generateSKU(name: string, existingSkus: string[]): string
// Ejemplo: generateSKU("Chocolate", ["CHO-001"]) → "CHO-002"

// Valida que un SKU sea único
isSkuUnique(sku: string, existingSkus: string[], currentSku?: string): boolean
// currentSku es para excluir el SKU actual al editar

// Formatea un SKU (mayúsculas)
formatSKU(sku: string): string
```

### Estados en `ProductForm.tsx`

- `skuErrorMessage` - Muestra mensaje de error si hay validación fallida
- `isSkuManuallyEdited` - Indica si el usuario cambió manualmente el SKU

### Propiedades

Nueva prop en ProductForm:
```typescript
existingProducts?: Product[]  // Lista de productos existentes
```

---

## 📝 Notas de Desarrollo

- El prefijo SKU siempre usa 3 letras (primeras 3 del nombre)
- Los números son secuenciales con formato `001`, `002`, `003`, etc.
- La validación es case-insensitive (compara en mayúsculas)
- Al editar, automáticamente excluye el SKU actual de la validación de duplicados

---

## ✨ Ejemplo Práctico

```
Productos Creados:
1. "Snickers" → SKU: SNA-001
2. "Snickers King Size" → SKU: SNA-002
3. "Snickers Ice Cream" → SKU: SNA-003
4. "Milky Way" → SKU: MIL-001
5. "Milky Way Minis" → SKU: MIL-002

Si intentas crear otro "Snickers" → Genera SNA-004 (automático)
Si intentas guardar dos productos con el mismo SKU → Muestra error
```

---

## 🐛 Troubleshooting

**P: El SKU no se auto-genera**
- R: Asegúrate que el nombre tenga al menos 3 letras
- R: Si editaste manualmente el SKU, reinicia el formulario (Cancelar y abrir de nuevo)

**P: El SKU se reemplaza cuando edito el nombre**
- R: Esto es normal si no editaste manualmente el SKU. Si quieres mantenerlo, cámbialo manualmente primero.

**P: No puedo guardar porque dice "SKU duplicado"**
- R: Cambia el SKU a uno diferente que no exista en la base de datos

---

¡Disfruta de la nueva funcionalidad de generación automática de SKU! 🎉
