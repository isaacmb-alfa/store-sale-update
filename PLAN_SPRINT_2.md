# Plan de Implementación SweetStore Manager
## Roadmap Sprint 2 - Productos de Prueba y Módulos Restantes

Basado en: `_MConverter.eu_SweetStore_Requisitos_v1.md`  
Versión: 1.0  
Fecha: Marzo 24, 2026

---

## 📋 Objetivo General

Cargar **productos de prueba variados** en todas las categorías y completar los módulos de:
- 🛒 **Ventas Diarias** (POS - Point of Sale)
- 💰 **Precios y Márgenes** (Configuración y lista de precios)
- 📊 **Reportes y Análisis** (KPIs, gráficas, historial)

---

## 📦 Fase 1: Productos de Prueba

### Objetivo
Cargar 30-40 productos reales en la base de datos cubriendo todas las categorías del negocio.

### Categorías a Poblar

Según documento de requisitos, tabla 4.3:

| Categoría | Margen Sugerido | Productos a Crear |
|-----------|-----------------|-------------------|
| Dulces Sueltos | 60-80% | 5 productos |
| Chocolates | 30-50% | 5 productos |
| Galletas | 35-55% | 5 productos |
| Refrescos/Bebidas | 25-40% | 5 productos |
| Botanas y Frituras | 40-60% | 5 productos |
| Snacks Empacados | 45-65% | 5 productos |

**Total: 30 productos base** (extensible a 40)

### Datos a Crear

#### A. Script Seed - `prisma/seed-products.ts`
Crear función que genere:
- **Categorías** con márgenes configurables
- **Productos** con SKU único, costo realista, stock inicial (20-100 unidades)
- **Precio sugerido** calculado automáticamente

#### B. Estructura de Producto Base

```typescript
{
  name: "Nombre Producto",
  sku: "SKU-001",
  category: "Dulces Sueltos",
  cost: 5.00,  // Costo MXN
  margin: 0.70, // 70% para dulces
  suggestedPrice: calculated, // 5 / (1 - 0.70) = 16.67
  stock: 50,
  minStock: 10,
  unit: "pieza"
}
```

### Plan de Ejecución (Sprint 2.1)

#### Paso 1: Crear Script Seed
- [ ] Archivo: `prisma/seed-products.ts`
- [ ] Función: ` seedCategories()` y `seedProducts()`
- [ ] Incluir: Cálculo automático de precio sugerido
- [ ] Validar: Márgenes según documento requisitos

#### Paso 2: Ejecutar Seed
- [ ] Comando: `npx tsc prisma/seed-products.ts && node ...`
- [ ] O: Agregar a `package.json` script: `npm run seed:products`
- [ ] Verificar: Productos en base de datos

#### Paso 3: Visualizar en UI
- [ ] Acceder a `/inventario`
- [ ] Buscar productos por nombre
- [ ] Verificar: Stock, precios, categorías

---

## 🛒 Fase 2: Módulo de Ventas Diarias (POS)

### Requisitos (Sección 6 del documento)

#### 6.1 Registro de Ventas
- [x] Interfaz tipo POS optimizada para tablet/desktop
- [ ] Búsqueda de productos por nombre, SKU, código de barras
- [ ] Selección de cantidad por producto
- [ ] Cálculo automático del total
- [ ] Métodos de pago: efectivo, tarjeta, transferencia
- [ ] Confirmación y descuento automático de inventario
- [ ] Notas opcionales a la venta

#### 6.2 Historial de Transacciones
- [ ] Lista de ventas del día con filtros
- [ ] Detalle de cada venta (productos, cantidades, precios, total)
- [ ] Opción para cancelar venta (solo ADMIN)
- [ ] Exportación a PDF/CSV

#### 6.3 Corte de Caja
- [ ] Resumen diario: total ventas, # transacciones, métodos pago
- [ ] Comparativa vs. día anterior
- [ ] Realizable en cualquier momento del día

### Estructura de Datos (Tablas Prisma - Ya existe)

```prisma
model Sale {
  id String @id @default(cuid())
  userId String
  totalAmount Float
  paymentMethod String // "efectivo" | "tarjeta" | "transferencia"
  notes String?
  items SaleItem[]
  createdAt DateTime @default(now())
  user User @relation(fields: [userId], references: [id])
}

model SaleItem {
  id String @id @default(cuid())
  saleId String
  productId String
  quantity Int
  unitPrice Float
  costPrice Float
  margin Float
  sale Sale @relation(fields: [saleId], references: [id])
  product Product @relation(fields: [productId], references: [id])
}
```

### Componentes a Crear (Sprint 2.2)

#### A. `components/ventas/POSGrid.tsx`
- Búsqueda de productos
- Grid con productos disponibles
- Click para agregar al carrito

#### B. `components/ventas/CartPanel.tsx`
- Panel lateral con ítems del carrito
- Cantidad ajustable por producto
- Cálculo de total en tiempo real
- Selector de método de pago
- Botón "Cobrar" / "Completar Venta"

#### C. `components/ventas/SaleHistory.tsx`
- Tabla con historial del día
- Filtros por método de pago, rango de horas
- Detalle clickeable por venta
- Botones Cancelar (si rol=ADMIN) y Retornar

#### D. `app/(auth)/ventas/page.tsx` - Completar
- Layout: POSGrid | CartPanel (70% | 30%)
- Abajo: SaleHistory (últimas 10 ventas)
- Botón: "Corte de Caja"

### API Routes a Crear (Sprint 2.2)

#### `app/api/sales/route.ts`
```typescript
// POST - Crear nueva venta
// GET - Listar ventas del día con filtros
```

#### `app/api/sales/[id]/route.ts`
```typescript
// GET - Detalle de venta
// PUT - Actualizar notas (solo si no completada)
// DELETE - Cancelar venta (solo ADMIN, revertir stock)
```

#### `app/api/sales/cash-out/route.ts`
```typescript
// POST - Generar corte de caja
// GET - Datos de corte (total, # transacciones, comparativa)
```

### Plan de Ejecución (Sprint 2.2)

| Tarea | Archivo | Estimado |
|-------|---------|----------|
| Crear POSGrid | `components/ventas/POSGrid.tsx` | 2h |
| Crear CartPanel | `components/ventas/CartPanel.tsx` | 2h |
| Crear SaleHistory | `components/ventas/SaleHistory.tsx` | 1.5h |
| API routes | `app/api/sales/route.ts` | 2h |
| useVentas hook | `hooks/useSales.ts` | 1.5h |
| Pagina Ventas | `app/(auth)/ventas/page.tsx` | 1.5h |
| **Total** | | **10.5h** |

---

## 💰 Fase 3: Módulo de Precios y Márgenes

### Requisitos (Sección 5 del documento)

#### 5.1 Cálculo Automático (YA IMPLEMENTADO ✅)
- [x] Fórmula: Precio Venta = Costo ÷ (1 − Margen%)
- [x] Cálculo al crear producto

#### 5.2 Generación de Lista de Precios
- [ ] Generar lista de todos los productos activos
- [ ] Columnas: Nombre, Categoría, Precio Venta, Margen
- [ ] Filtrable por segmento
- [ ] **Exportación a PDF** para impresión

#### 5.3 Configuración de Márgenes
- [ ] Panel de administración para editar márgenes por categoría
- [ ] Al cambiar margen → actualizar precio sugerido de todos los productos
- [ ] Histórico de cambios de margen

### Componentes a Crear (Sprint 2.3)

#### A. `components/precios/MarginConfig.tsx`
- Tabla editable de categorías y márgenes
- Solo visible para rol ADMIN
- Inputs de margen (0-100%)
- Botón "Guardar" con validación
- Confirmación: "Esto recalculará X productos"

#### B. `components/precios/PriceListTable.tsx`
- Tabla: Producto | Categoría | Costo | Precio Venta | Margen %
- Seleccionar filtro: "Todas" | "Dulces" | "Chocolates" | etc.
- Botón "Exportar PDF"
- Botón "Imprimir"

#### C. Modal PDF Export
- Usar librería: `jspdf` + `jspdf-autotable`
- Incluir: Logo, fecha, total productos
- Formato: Tabla bonita lista para impresión

#### D. `app/(auth)/precios/page.tsx` - Completar
- Sección 1: MarginConfig (si ADMIN)
- Sección 2: PriceListTable
- Historial de listas generadas

### API Routes a Crear (Sprint 2.3)

#### `app/api/categories/route.ts` - ACTUALIZAR
```typescript
// PUT - Actualizar margen de categoría
// POST - Crear nueva categoría (solo ADMIN)
```

#### `app/api/price-lists/route.ts`
```typescript
// GET - Listar listas generadas
// POST - Generar nueva lista
```

#### `app/api/price-lists/[id]/export/route.ts`
```typescript
// GET - Exportar lista como PDF
```

### Plan de Ejecución (Sprint 2.3)

| Tarea | Archivo | Estimado |
|-------|---------|----------|
| MarginConfig | `components/precios/MarginConfig.tsx` | 1.5h |
| PriceListTable | `components/precios/PriceListTable.tsx` | 1.5h |
| PDF Export | Lógica export | 1h |
| API routes | `app/api/categories/route.ts` | 1h |
| Página Precios | `app/(auth)/precios/page.tsx` | 1h |
| **Total** | | **6h** |

---

## 📊 Fase 4: Módulo de Reportes y Análisis

### Requisitos (Sección 7 del documento)

#### 7.1 Reporte Margen
- [ ] Top 10 productos por margen ganancia
- [ ] Gráfica de barras (Recharts)
- [ ] Margen promedio de tienda
- [ ] Filtrable por categoría y período

#### 7.2 Reporte Productos Más Vendidos
- [ ] Top 10/20 por unidades vendidas
- [ ] Top por ingresos generados
- [ ] Comparativa semana actual vs anterior
- [ ] Gráfica de dona por segmento

#### 7.3 Reporte Rotación de Inventario
- [ ] Productos sin movimiento en 7/15/30 días
- [ ] Cálculo: días_inventario = stock_actual / promedio_ventas_diarias
- [ ] Semaforización: Verde (normal) | Amarillo (baja) | Rojo (sin movimiento)
- [ ] Alerta de sobrestock

#### 7.4 Reporte Ventas por Período
- [ ] Gráfica línea: Ventas diarias del mes
- [ ] Resumen semanal (identificar días pico)
- [ ] Desglose por segmento
- [ ] Comparativa mes actual vs mes anterior

### Componentes a Crear (Sprint 2.4)

#### A. `components/reportes/MarginReport.tsx`
- Gráfica barras con Recharts
- Tabla debajo con detalles
- Filtro: Categoría, Período

#### B. `components/reportes/SalesReport.tsx`
- Gráfica línea: Ventas diarias
- Gráfica dona: Desglose por segmento
- KPI comparativo: Mes actual vs anterior
- Especiales: Día pico, categoría bestseller

#### C. `components/reportes/RotationReport.tsx`
- Tabla con indicador de color (semáforo)
- Columnas: Producto | Stock | Ventas/Día | Días Inventario | Estado
- Filtro: Mostrar solo críticos, todos, etc.

#### D. `app/(auth)/reportes/page.tsx` - Completar
- Tabs: Margen | Ventas | Rotación
- Selector de período (Week, Month, Custom)
- Botón exportar datos (CSV/PDF)

### Lógica de Cálculo

#### Días de Inventario
```
días_inventario = stock_actual / (ventas_totales_período / días_período)
```

Ejemplo: Stock=50, Ventas=75 unidades en 30 días
```
promedio_ventas_diarias = 75 / 30 = 2.5
días_inventario = 50 / 2.5 = 20 días
```

Semaforización:
- 🟢 Verde: 7-30 días (rotación normal)
- 🟡 Amarillo: 30-60 días (baja rotación)
- 🔴 Rojo: >60 días o 0 ventas (crítico)

### API Routes a Crear (Sprint 2.4)

#### `app/api/reports/margin/route.ts`
```typescript
// GET - Reportes por margen (top 10, promedio, por categoría)
```

#### `app/api/reports/sales/route.ts`
```typescript
// GET - Reportes de ventas (diarias, semanales, comparativas)
```

#### `app/api/reports/rotation/route.ts`
```typescript
// GET - Análisis de rotación de inventario
```

### Plan de Ejecución (Sprint 2.4)

| Tarea | Archivo | Estimado |
|-------|---------|----------|
| MarginReport | `components/reportes/MarginReport.tsx` | 2h |
| SalesReport | `components/reportes/SalesReport.tsx` | 2.5h |
| RotationReport | `components/reportes/RotationReport.tsx` | 1.5h |
| API routes | `app/api/reports/*` | 3h |
| Página Reportes | `app/(auth)/reportes/page.tsx` | 1.5h |
| **Total** | | **10.5h** |

---

## 📈 Fase 5: Validaciones y Testing

### Validaciones con Zod

#### Estructura de Validaciones

```typescript
// schemas/products.ts
export const createProductSchema = z.object({
  name: z.string().min(1).max(100),
  sku: z.string().regex(/^[A-Z0-9-]+$/),
  categoryId: z.string().cuid(),
  costPrice: z.number().positive(),
  stock: z.number().int().nonnegative(),
  minStock: z.number().int().nonnegative(),
});

// schemas/sales.ts
export const createSaleSchema = z.object({
  items: z.array(z.object({
    productId: z.string().cuid(),
    quantity: z.number().int().positive(),
    unitPrice: z.number().positive(),
  })),
  paymentMethod: z.enum(["efectivo", "tarjeta", "transferencia"]),
  notes: z.string().optional(),
});
```

### Testing Checklist

- [ ] Crear producto → stock baja correctamente
- [ ] Vender 5 unidades → stock actualiza a stock-5
- [ ] Cambiar margen → precio sugerido recalcula
- [ ] Reportes → datos correctos según período
- [ ] Rotación → semaforización correcta
- [ ] Export PDF → genera archivo válido
- [ ] Rol VENDEDOR → no ve MarginConfig
- [ ] Rol ADMIN → acceso a todas las funciones

---

## 🗓️ Timeline Estimado

### Sprint 2: Semana 1-2 de Abril 2026

| Fase | Duración | Semana |
|------|----------|--------|
| **2.1: Productos Prueba** | 2h | W1-Mon |
| **2.2: Módulo Ventas** | 10.5h | W1-Tue → W1-Fri |
| **2.3: Módulo Precios** | 6h | W2-Mon → W2-Wed |
| **2.4: Módulo Reportes** | 10.5h | W2-Thu → W3-Mon |
| **2.5: Testing + Validaciones** | 4h | W3-Tue + W3-Wed |
| **Buffer (imprevistos)** | 3h | W3-Thu |
| **TOTAL** | **36 horas** | **2.5 semanas** |

### Velocidad de Desarrollo
- Promedio: 15-16 horas/semana
- Total estimado: 2.5 semanas de desarrollo
- Incluye testing y debugging

---

## ✅ Criterios de Aceptación Final

Basados en requisitos documento:

1. ✅ Producto registrado con costo → precio sugerido automático
2. ✅ Vender producto → stock reduce correctamente
3. ✅ Reporte rotación → muestra productos sin movimiento últimos 30 días
4. ✅ Lista precios → exporta PDF correctamente
5. ✅ Reportes margen → % ganancia por producto/categoría
6. ✅ Vendedor (rol) → no accede configuración márgenes
7. ✅ POS → completa venta en <5 clics
8. ✅ Respuesta API → <500ms para registrar venta

---

## 📚 Referencias

Documento requisitos: `_MConverter.eu_SweetStore_Requisitos_v1.md`

Secciones aplicables:
- Sección 4: Módulo Inventario ✅ (Completado)
- Sección 5: Módulo Precios y Márgenes (Sprint 2.3)
- Sección 6: Módulo Ventas Diarias (Sprint 2.2)
- Sección 7: Módulo Reportes (Sprint 2.4)
- Sección 8: Modelo DB Neon ✅ (Completado)
- Sección 10: Requisitos No Funcionales (Testing)

---

**Versión**: 1.0  
**Fecha**: Marzo 24, 2026  
**Estado**: 📋 PLANIFICADO - Listo para iniciar Sprint 2
