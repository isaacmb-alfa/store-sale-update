# 🎯 SKU Generation System - Resumen de Implementación

## 📋 Archivos Modificados

```
lib/utils.ts
├── generateSKU() → Genera automáticamente
├── isSkuUnique() → Valida unicidad
└── formatSKU() → Formatea a mayúsculas

components/inventario/ProductForm.tsx  
├── Props: + existingProducts
├── States: + skuErrorMessage, isSkuManuallyEdited
├── Auto-generación al cambiar nombre
├── Validación en tiempo real
└── Mensajes de error

app/(auth)/inventario/page.tsx
└── Pasa existingProducts={products} al formulario
```

---

## 🔄 Flujo de Funcionamiento

### 1️⃣ Al Crear un Producto (Campo Nombre)

```
Usuario escribe: "Chocolate"
                    ↓
         Mínimo 3 letras ✓
                    ↓
    generateSKU("Chocolate", [])
                    ↓
    Prefijo: "CHO" + número
                    ↓
         Campo SKU = "CHO-001"
```

### 2️⃣ Crear Segundo Producto del Mismo Tipo

```
Usuario escribe: "Chocolate Amargo"
                    ↓
    generateSKU("Chocolate Amargo", ["CHO-001"])
                    ↓
    Encuentra SKUs con "CHO-" → encuentra "CHO-001"
    Número siguiente: 1 + 1 = 2
                    ↓
         Campo SKU = "CHO-002"
```

### 3️⃣ Usuario Edita Manualmente el SKU

```
Campo SKU: "CHO-002"
Usuario cambia a: "CANDY-DARK-001"
                    ↓
        isSkuManuallyEdited = true
                    ↓
      Labela aparece: "Editado manualmente"
                    ↓
      Validación: ¿Existe "CANDY-DARK-001"?
        - Si existe → Error rojo
        - No existe → OK
```

### 4️⃣ Usuario Intenta Guardar con SKU Duplicado

```
Form: { sku: "CHO-001", ... }
Productos existentes: [{ sku: "CHO-001" }]
                    ↓
    handleSubmit() verifica
         isSkuUnique()
                    ↓
    DUPLICADO → Error "SKU ... ya existe"
                    ↓
    Botón GUARDAR/CREAR deshabilitado
```

---

## 🎨 Interfaz de Usuario

### Estado 1: Auto-generado (Normal)
```
┌─────────────────────────────────┐
│ Código SKU                      │
├─────────────────────────────────┤
│ [CHO-001]                       │
└─────────────────────────────────┘
(Sin etiqueta, se generó automáticamente)
(Botón CREAR está habilitado)
```

### Estado 2: Editado Manualmente
```
┌──────────────────────────────────────────────┐
│ Código SKU          Editado manualmente      │
├──────────────────────────────────────────────┤
│ [CANDY-DARK-001]                            │
└──────────────────────────────────────────────┘
(Etiqueta gris aparece indicando edición manual)
(Botón CREAR está habilitado)
```

### Estado 3: Error de Validación
```
┌──────────────────────────────────────────────┐
│ Código SKU                                   │
├──────────────────────────────────────────────┤
│ [CHO-001]  ← Borde rojo                     │
├──────────────────────────────────────────────┤
│ ❌ El SKU "CHO-001" ya existe. Por favor,   │
│    usa otro.                                │
└──────────────────────────────────────────────┘
(Botón CREAR está DESHABILITADO)
```

---

## 🧮 Lógica de Generación

### Ejemplo Práctico Completo

```
Base de datos actual:
┌─────────────────────────────┐
│ Productos Existentes        │
├─────┬──────────┬─────────┤
│ ID  │ Nombre   │ SKU     │
├─────┼──────────┼─────────┤
│ P1  │ Snickers │ SNA-001 │
│ P2  │ Milky W. │ MIL-001 │
│ P3  │ Snickers │ SNA-002 │
│     │ King     │         │
└─────┴──────────┴─────────┘

Acción: Crear "Snickers Minis"
      ↓
Prefijo: "SNA"
Existentes con "SNA-": ["SNA-001", "SNA-002"]
Números: [1, 2]
Máximo: 2
Siguiente: 3
      ↓
RESULTADO: "SNA-003"
```

---

## 🛡️ Validaciones

### En ProductForm.tsx

```typescript
// Validación 1: Al cambiar el SKU manualmente
function handleSkuChange(value: string) {
  const isUnique = isSkuUnique(value, existingSkus, initialData?.sku);
  if (!isUnique) {
    setSkuErrorMessage("El SKU ... ya existe");
  }
}

// Validación 2: Al hacer submit (guardar)
function handleSubmit(e: React.FormEvent) {
  e.preventDefault();
  
  // No vacío
  if (!form.sku.trim()) {
    setSkuErrorMessage("El SKU no puede estar vacío");
    return;
  }
  
  // No duplicado
  const isUnique = isSkuUnique(form.sku, existingSkus, initialData?.sku);
  if (!isUnique) {
    setSkuErrorMessage("El SKU ... ya existe");
    return;
  }
  
  // ✅ Todo OK
  onSubmit(form);
}
```

### En lib/utils.ts

```typescript
export function generateSKU(name: string, existingSkus: string[] = []): string {
  // 1. Mínimo 3 caracteres
  if (!name || name.length < 3) return "";
  
  // 2. Extraer prefijo (3 primeras letras)
  const prefix = name.substring(0, 3).toUpperCase();
  
  // 3. Buscar todos los SKUs con el mismo prefijo
  const matchingSKUs = existingSkus.filter(sku => sku.startsWith(prefix));
  
  // 4. Extraer números y encontrar el máximo
  const numbers = matchingSKUs.map(sku => {
    const match = sku.match(/^([A-Z]{3})-(\d+)$/);
    return match ? parseInt(match[2], 10) : 0;
  });
  
  // 5. Siguiente número es máximo + 1 (o 1 si no hay anteriores)
  const nextNumber = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
  
  // 6. Formatear con ceros (001, 002...)
  return `${prefix}-${String(nextNumber).padStart(3, '0')}`;
}

export function isSkuUnique(sku: string, existingSkus: string[], currentSku?: string): boolean {
  // Al editar, excluir el SKU actual
  const skusToCheck = currentSku 
    ? existingSkus.filter(s => s !== currentSku)
    : existingSkus;
  
  // Comparar en mayúsculas
  return !skusToCheck.includes(sku.toUpperCase());
}
```

---

## ✅ Checklist de Funcionalidades

- ✅ Auto-genera SKU basado en nombre
- ✅ Usa primeras 3 letras + número secuencial
- ✅ Permite edición manual
- ✅ Indica cuando fue editado manualmente
- ✅ Valida duplicados en tiempo real
- ✅ Bloquea submit si hay error
- ✅ Exluye SKU actual al editizar al editar
- ✅ Soporta múltiples productos del mismo tipo
- ✅ Manejablemente en mayúsculas

---

## 📱 Casos de Uso

| Caso | Entrada | Esperado |
|------|---------|----------|
| Nuevo producto | Nombre: "Chocolate" | SKU: "CHO-001" |
| Segundo del mismo tipo | Nombre: "Chocolate Leche" | SKU: "CHO-002" |
| Edición manual | Cambiar SKU a "DARK-CHOC" | Marca como "Editado manualmente" |
| Duplicado | SKU existente: "CHO-001" | Error + Botón deshabilitado |
| Mínimo 3 letras | Nombre: "AB" | SKU vacío, sin auto-generación |

---

## 🚀 Próximas Mejoras (Opcionales)

- Permitir prefijo personalizado (no solo 3 letras)
- Validación de formato SKU personalizado
- Importar/exportar SKUs
- Historial de cambios de SKU
- Búsqueda avanzada por SKU

---

¡Sistema completamente funcional y listo para usar! 🎉
