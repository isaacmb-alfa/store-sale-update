# Schema Reference — Sweet Store Manager

Modelos Prisma con anotaciones de diseño. Este archivo es la fuente de verdad para la estructura de datos.

> **Regla de oro**: todo modelo lleva `tenantId`, `updatedAt`, y `deletedAt`. Sin excepciones.

---

## Modelo base (campos comunes)

Todos los modelos heredan lógicamente estos campos:

```prisma
id        String    @id @default(cuid())
tenantId  String
createdAt DateTime  @default(now())
updatedAt DateTime  @updatedAt
deletedAt DateTime?
```

---

## Tenant

```prisma
model Tenant {
  id              String    @id @default(cuid())
  name            String
  slug            String    @unique
  plan            String    @default("basic")  // "basic" | "pro" | "enterprise"
  syncWindowHour  Int       @default(2)         // hora UTC para sync diario (0-23)
  lastSyncAt      DateTime?
  isActive        Boolean   @default(true)
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  users           User[]
  products        Product[]
  categories      Category[]
  segments        Segment[]
  priceLists      PriceList[]
  sales           Sale[]
  inventoryItems  InventoryItem[]
  syncLogs        SyncLog[]
}
```

---

## User

```prisma
model User {
  id         String    @id @default(cuid())
  tenantId   String
  tenant     Tenant    @relation(fields: [tenantId], references: [id])
  email      String
  name       String
  role       Role      @default(VENDEDOR)
  isActive   Boolean   @default(true)
  createdAt  DateTime  @default(now())
  updatedAt  DateTime  @updatedAt
  deletedAt  DateTime?

  sales      Sale[]

  @@unique([tenantId, email])
  @@index([tenantId, role])
}

enum Role {
  SUPER_ADMIN
  ADMIN
  ENCARGADO
  VENDEDOR
}
```

---

## Categoría y Segmento

```prisma
model Category {
  id        String    @id @default(cuid())
  tenantId  String
  tenant    Tenant    @relation(fields: [tenantId], references: [id])
  name      String
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
  deletedAt DateTime?

  segments  Segment[]
  products  Product[]

  @@unique([tenantId, name])
  @@index([tenantId])
}

model Segment {
  id         String    @id @default(cuid())
  tenantId   String
  tenant     Tenant    @relation(fields: [tenantId], references: [id])
  categoryId String
  category   Category  @relation(fields: [categoryId], references: [id])
  name       String
  createdAt  DateTime  @default(now())
  updatedAt  DateTime  @updatedAt
  deletedAt  DateTime?

  products   Product[]

  @@unique([tenantId, categoryId, name])
  @@index([tenantId, categoryId])
}
```

---

## Product

```prisma
model Product {
  id          String    @id @default(cuid())
  tenantId    String
  tenant      Tenant    @relation(fields: [tenantId], references: [id])
  categoryId  String?
  category    Category? @relation(fields: [categoryId], references: [id])
  segmentId   String?
  segment     Segment?  @relation(fields: [segmentId], references: [id])

  name        String
  sku         String
  description String?
  basePrice   Decimal   @db.Decimal(10, 2)
  isActive    Boolean   @default(true)

  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  deletedAt   DateTime?

  priceListItems PriceListItem[]
  inventoryItem  InventoryItem?
  saleItems      SaleItem[]

  @@unique([tenantId, sku])
  @@index([tenantId, categoryId, segmentId])
}
```

---

## PriceList

```prisma
model PriceList {
  id        String    @id @default(cuid())
  tenantId  String
  tenant    Tenant    @relation(fields: [tenantId], references: [id])
  name      String
  isDefault Boolean   @default(false)
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
  deletedAt DateTime?

  items     PriceListItem[]

  @@unique([tenantId, name])
  @@index([tenantId])
}

model PriceListItem {
  id          String    @id @default(cuid())
  tenantId    String
  priceListId String
  priceList   PriceList @relation(fields: [priceListId], references: [id])
  productId   String
  product     Product   @relation(fields: [productId], references: [id])
  price       Decimal   @db.Decimal(10, 2)
  updatedAt   DateTime  @updatedAt
  deletedAt   DateTime?

  @@unique([priceListId, productId])
  @@index([tenantId, priceListId])
}
```

---

## Inventory

```prisma
model InventoryItem {
  id         String    @id @default(cuid())
  tenantId   String
  tenant     Tenant    @relation(fields: [tenantId], references: [id])
  productId  String    @unique
  product    Product   @relation(fields: [productId], references: [id])
  stock      Int       @default(0)
  minStock   Int       @default(0)
  updatedAt  DateTime  @updatedAt
  deletedAt  DateTime?

  movements  StockMovement[]

  @@index([tenantId])
}

// Append-only: nunca modificar, solo insertar
model StockMovement {
  id              String        @id @default(cuid())
  tenantId        String
  inventoryItemId String
  inventoryItem   InventoryItem @relation(fields: [inventoryItemId], references: [id])
  type            MovementType
  quantity        Int           // positivo = entrada, negativo = salida
  reason          String?
  referenceId     String?       // saleId u otro origen
  createdAt       DateTime      @default(now())

  @@index([tenantId, inventoryItemId])
}

enum MovementType {
  PURCHASE      // entrada por compra
  SALE          // salida por venta
  ADJUSTMENT    // ajuste manual
  RETURN        // devolución
  TRANSFER      // entre ubicaciones (futuro)
}
```

---

## Sale (append-only)

```prisma
// Sale es inmutable una vez creada. Para cancelar: status = CANCELLED
model Sale {
  id          String     @id @default(cuid())
  tenantId    String
  tenant      Tenant     @relation(fields: [tenantId], references: [id])
  userId      String
  user        User       @relation(fields: [userId], references: [id])
  status      SaleStatus @default(COMPLETED)
  total       Decimal    @db.Decimal(10, 2)
  discount    Decimal    @default(0) @db.Decimal(10, 2)
  notes       String?
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt

  items       SaleItem[]

  @@index([tenantId, userId, createdAt])
}

model SaleItem {
  id         String  @id @default(cuid())
  tenantId   String
  saleId     String
  sale       Sale    @relation(fields: [saleId], references: [id])
  productId  String
  product    Product @relation(fields: [productId], references: [id])
  quantity   Int
  unitPrice  Decimal @db.Decimal(10, 2)
  subtotal   Decimal @db.Decimal(10, 2)

  @@index([tenantId, saleId])
}

enum SaleStatus {
  COMPLETED
  CANCELLED
  PENDING
}
```

---

## SyncQueue (solo en cliente SQLite o PosgresSQL)

```prisma
// Este modelo existe SOLO en la DB local del cliente
model SyncQueue {
  id        String    @id @default(cuid())
  entity    String    // nombre del modelo: "Product", "Sale", etc.
  entityId  String
  action    String    // "create" | "update" | "delete"
  payload   Json
  createdAt DateTime  @default(now())
  syncedAt  DateTime?
  retries   Int       @default(0)
  error     String?

  @@index([syncedAt, createdAt])
}
```

---

## SyncLog (en servidor, por tenant)

```prisma
model SyncLog {
  id          String    @id @default(cuid())
  tenantId    String
  tenant      Tenant    @relation(fields: [tenantId], references: [id])
  startedAt   DateTime
  completedAt DateTime?
  status      String    // "success" | "partial" | "failed"
  pushed      Int       @default(0)   // registros enviados
  pulled      Int       @default(0)   // registros recibidos
  conflicts   Int       @default(0)   // conflictos resueltos
  errors      Json?                   // detalle de errores si los hay
  createdAt   DateTime  @default(now())

  @@index([tenantId, startedAt])
}
```

---

## Índices recomendados para RLS

```sql
-- Activar RLS en Postgres (ejecutar por tabla)
ALTER TABLE "Product" ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "Product"
  USING ("tenantId" = current_setting('app.tenant_id')::uuid);

-- Repetir para: User, Category, Segment, PriceList, PriceListItem,
-- InventoryItem, StockMovement, Sale, SaleItem, SyncLog
```
