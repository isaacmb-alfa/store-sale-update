# SweetStore Manager — Guía de Construcción de Interfaz

> **Alcance de este documento**: UI completa con datos mock. Sin base de datos real ni autenticación.  
> El sistema está arquitecturado para que al agregar Neon + NextAuth.js solo se sustituyan las fuentes de datos.

---

## Stack UI

| Capa | Tecnología |
|------|-----------|
| Framework | Next.js 14 (App Router) |
| Estilos | Tailwind CSS v3 |
| Componentes | shadcn/ui |
| Íconos | lucide-react |
| Gráficas | Recharts |
| Fuentes | Google Fonts (Sora + DM Sans) |
| Estado local | React useState / useReducer |

```bash
npx create-next-app@latest sweetstore --typescript --tailwind --eslint --app
cd sweetstore
npx shadcn@latest init
npx shadcn@latest add card table badge button input select dialog sheet tabs
npm install recharts lucide-react
```

---

## Estructura de Carpetas

```
sweetstore/
├── app/
│   ├── layout.tsx                  # Layout raíz con fuentes y sidebar
│   ├── page.tsx                    # Redirect a /dashboard
│   ├── dashboard/
│   │   └── page.tsx                # Vista principal con KPIs y gráficas
│   ├── inventario/
│   │   └── page.tsx                # Tabla de productos + acciones
│   ├── ventas/
│   │   └── page.tsx                # POS + historial del día
│   ├── precios/
│   │   └── page.tsx                # Lista de precios + configuración de márgenes
│   └── reportes/
│       └── page.tsx                # Reportes de margen, rotación y ventas
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx             # Navegación principal
│   │   └── TopBar.tsx              # Header con nombre de usuario mock
│   ├── dashboard/
│   │   ├── KPICard.tsx             # Tarjeta de métrica con ícono
│   │   ├── SalesChart.tsx          # Gráfica de ventas diarias (Recharts)
│   │   └── TopProductsChart.tsx    # Top 5 productos (bar chart)
│   ├── inventario/
│   │   ├── ProductTable.tsx        # Tabla con badge de segmento y stock
│   │   ├── ProductForm.tsx         # Formulario en Sheet lateral
│   │   └── StockBadge.tsx          # Badge semáforo de stock
│   ├── ventas/
│   │   ├── POSGrid.tsx             # Grid de productos para venta rápida
│   │   ├── CartPanel.tsx           # Panel lateral del carrito
│   │   └── SaleHistory.tsx         # Historial de ventas del día
│   ├── precios/
│   │   ├── PriceListTable.tsx      # Tabla de precios con precio sugerido
│   │   └── MarginConfig.tsx        # Sliders de margen por segmento
│   └── reportes/
│       ├── MarginReport.tsx        # Top productos por margen
│       ├── RotationReport.tsx      # Semáforo de rotación
│       └── SalesReport.tsx         # Gráfica de ventas por período
├── lib/
│   ├── mock-data.ts                # Todos los datos de prueba
│   ├── utils.ts                    # formatCurrency, calcMargin, etc.
│   └── types.ts                    # Interfaces TypeScript
└── hooks/
    ├── useProducts.ts              # Hook de productos (mock → luego DB)
    ├── useSales.ts                 # Hook de ventas (mock → luego DB)
    └── useCategories.ts            # Hook de categorías (mock → luego DB)
```

---

## Tipos TypeScript — `lib/types.ts`

```typescript
export type Segment =
  | "dulces_sueltos"
  | "chocolates"
  | "galletas"
  | "refrescos"
  | "botanas"
  | "snacks";

export interface Category {
  id: string;
  name: string;
  segment: Segment;
  marginPercentage: number; // 0-100
  color: string;            // Color hex para badges
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  categoryId: string;
  costPrice: number;
  sellingPrice: number;
  suggestedPrice: number;   // Calculado: costPrice / (1 - margin)
  stockQuantity: number;
  minStock: number;
  unit: "pieza" | "litro" | "gramo" | "caja";
  active: boolean;
  priceIsManual: boolean;   // true si el usuario sobrescribió el precio
}

export type StockStatus = "ok" | "low" | "critical" | "out";

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  margin: number;           // % calculado en el momento de la venta
}

export interface Sale {
  id: string;
  items: SaleItem[];
  total: number;
  paymentMethod: "efectivo" | "tarjeta" | "transferencia";
  notes?: string;
  createdAt: Date;
  userId: string;           // Listo para auth: actualmente "mock-user"
}

export interface MarginConfig {
  segment: Segment;
  percentage: number;
}

// ─── Utilidad: calcula precio sugerido ───────────────────────────
// Fórmula: costo / (1 - margen)
export function calcSuggestedPrice(cost: number, marginPct: number): number {
  if (marginPct >= 100) return cost;
  return cost / (1 - marginPct / 100);
}

// ─── Utilidad: evalúa estado de stock ────────────────────────────
export function getStockStatus(qty: number, min: number): StockStatus {
  if (qty === 0) return "out";
  if (qty <= min * 0.5) return "critical";
  if (qty <= min) return "low";
  return "ok";
}
```

---

## Datos Mock — `lib/mock-data.ts`

```typescript
import { Category, Product, Sale } from "./types";

export const CATEGORIES: Category[] = [
  { id: "cat-1", name: "Dulces Sueltos",  segment: "dulces_sueltos", marginPercentage: 70, color: "#F59E0B" },
  { id: "cat-2", name: "Chocolates",      segment: "chocolates",     marginPercentage: 40, color: "#92400E" },
  { id: "cat-3", name: "Galletas",        segment: "galletas",       marginPercentage: 45, color: "#D97706" },
  { id: "cat-4", name: "Refrescos",       segment: "refrescos",      marginPercentage: 30, color: "#3B82F6" },
  { id: "cat-5", name: "Botanas",         segment: "botanas",        marginPercentage: 50, color: "#EF4444" },
  { id: "cat-6", name: "Snacks",          segment: "snacks",         marginPercentage: 55, color: "#10B981" },
];

export const PRODUCTS: Product[] = [
  { id: "p-01", name: "Paleta Payaso",       sku: "DUL-001", categoryId: "cat-1", costPrice: 2.5,  sellingPrice: 5,    suggestedPrice: 8.33,  stockQuantity: 120, minStock: 30, unit: "pieza", active: true,  priceIsManual: true },
  { id: "p-02", name: "Gomitas Ositos",      sku: "DUL-002", categoryId: "cat-1", costPrice: 1.8,  sellingPrice: 5,    suggestedPrice: 6.00,  stockQuantity: 8,   minStock: 20, unit: "pieza", active: true,  priceIsManual: true },
  { id: "p-03", name: "Snickers",            sku: "CHO-001", categoryId: "cat-2", costPrice: 12,   sellingPrice: 18,   suggestedPrice: 20.00, stockQuantity: 45,  minStock: 15, unit: "pieza", active: true,  priceIsManual: false },
  { id: "p-04", name: "Kinder Sorpresa",     sku: "CHO-002", categoryId: "cat-2", costPrice: 18,   sellingPrice: 28,   suggestedPrice: 30.00, stockQuantity: 22,  minStock: 10, unit: "pieza", active: true,  priceIsManual: false },
  { id: "p-05", name: "Oreo Original",       sku: "GAL-001", categoryId: "cat-3", costPrice: 14,   sellingPrice: 22,   suggestedPrice: 25.45, stockQuantity: 0,   minStock: 12, unit: "pieza", active: true,  priceIsManual: false },
  { id: "p-06", name: "Marías Gamesa",       sku: "GAL-002", categoryId: "cat-3", costPrice: 10,   sellingPrice: 16,   suggestedPrice: 18.18, stockQuantity: 67,  minStock: 20, unit: "pieza", active: true,  priceIsManual: false },
  { id: "p-07", name: "Coca-Cola 600ml",     sku: "REF-001", categoryId: "cat-4", costPrice: 13,   sellingPrice: 18,   suggestedPrice: 18.57, stockQuantity: 34,  minStock: 24, unit: "pieza", active: true,  priceIsManual: false },
  { id: "p-08", name: "Agua Ciel 1L",        sku: "REF-002", categoryId: "cat-4", costPrice: 7,    sellingPrice: 12,   suggestedPrice: 10.00, stockQuantity: 6,   minStock: 24, unit: "pieza", active: true,  priceIsManual: true },
  { id: "p-09", name: "Sabritas Sal 45g",    sku: "BOT-001", categoryId: "cat-5", costPrice: 8,    sellingPrice: 14,   suggestedPrice: 16.00, stockQuantity: 53,  minStock: 20, unit: "pieza", active: true,  priceIsManual: false },
  { id: "p-10", name: "Ruffles Queso 45g",   sku: "BOT-002", categoryId: "cat-5", costPrice: 8,    sellingPrice: 14,   suggestedPrice: 16.00, stockQuantity: 3,   minStock: 20, unit: "pieza", active: true,  priceIsManual: false },
  { id: "p-11", name: "Barra Nature Valley", sku: "SNA-001", categoryId: "cat-6", costPrice: 16,   sellingPrice: 26,   suggestedPrice: 35.56, stockQuantity: 18,  minStock: 10, unit: "pieza", active: true,  priceIsManual: false },
  { id: "p-12", name: "Cacahuates Japones",  sku: "SNA-002", categoryId: "cat-6", costPrice: 9,    sellingPrice: 18,   suggestedPrice: 20.00, stockQuantity: 41,  minStock: 15, unit: "pieza", active: true,  priceIsManual: false },
];

export const MOCK_SALES: Sale[] = [
  {
    id: "s-001", total: 72, paymentMethod: "efectivo", userId: "mock-user",
    createdAt: new Date(Date.now() - 1000 * 60 * 30),
    items: [
      { productId: "p-07", productName: "Coca-Cola 600ml", quantity: 2, unitPrice: 18, costPrice: 13, margin: 27.78 },
      { productId: "p-09", productName: "Sabritas Sal 45g", quantity: 2, unitPrice: 14, costPrice: 8,  margin: 42.86 },
      { productId: "p-01", productName: "Paleta Payaso",   quantity: 4, unitPrice: 5,  costPrice: 2.5, margin: 50 },
    ]
  },
  {
    id: "s-002", total: 46, paymentMethod: "tarjeta", userId: "mock-user",
    createdAt: new Date(Date.now() - 1000 * 60 * 90),
    items: [
      { productId: "p-03", productName: "Snickers",        quantity: 1, unitPrice: 18, costPrice: 12, margin: 33.33 },
      { productId: "p-08", productName: "Agua Ciel 1L",    quantity: 2, unitPrice: 12, costPrice: 7,  margin: 41.67 },
      { productId: "p-06", productName: "Marías Gamesa",   quantity: 1, unitPrice: 16, costPrice: 10, margin: 37.5 },
    ]
  },
];

// Ventas de los últimos 7 días para gráficas
export const WEEKLY_SALES = [
  { day: "Lun", total: 480, transactions: 18 },
  { day: "Mar", total: 620, transactions: 24 },
  { day: "Mié", total: 390, transactions: 15 },
  { day: "Jue", total: 710, transactions: 28 },
  { day: "Vie", total: 950, transactions: 36 },
  { day: "Sáb", total: 1240, transactions: 47 },
  { day: "Dom", total: 860, transactions: 33 },
];

export const TOP_PRODUCTS_DATA = [
  { name: "Coca-Cola 600ml", sold: 94, revenue: 1692 },
  { name: "Sabritas Sal",    sold: 78, revenue: 1092 },
  { name: "Paleta Payaso",   sold: 63, revenue: 315 },
  { name: "Snickers",        sold: 45, revenue: 810 },
  { name: "Oreo Original",   sold: 38, revenue: 836 },
];
```

---

## Utilidades — `lib/utils.ts`

```typescript
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { StockStatus } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Formato moneda MXN
export function formatMXN(amount: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(amount);
}

// Formato porcentaje
export function formatPct(value: number): string {
  return `${value.toFixed(1)}%`;
}

// Color de badge por stock status
export const stockStatusConfig: Record<StockStatus, { label: string; className: string }> = {
  ok:       { label: "Normal",   className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  low:      { label: "Bajo",     className: "bg-amber-100 text-amber-700 border-amber-200" },
  critical: { label: "Crítico",  className: "bg-orange-100 text-orange-700 border-orange-200" },
  out:      { label: "Agotado",  className: "bg-red-100 text-red-700 border-red-200" },
};

// Color y label por segmento
export const segmentConfig = {
  dulces_sueltos: { label: "Dulces Sueltos", bg: "bg-amber-100",   text: "text-amber-800" },
  chocolates:     { label: "Chocolates",     bg: "bg-stone-100",   text: "text-stone-800" },
  galletas:       { label: "Galletas",       bg: "bg-orange-100",  text: "text-orange-800" },
  refrescos:      { label: "Refrescos",      bg: "bg-blue-100",    text: "text-blue-800" },
  botanas:        { label: "Botanas",        bg: "bg-red-100",     text: "text-red-800" },
  snacks:         { label: "Snacks",         bg: "bg-emerald-100", text: "text-emerald-800" },
};
```

---

## Hooks con Datos Mock

### `hooks/useProducts.ts`
```typescript
"use client";
import { useState } from "react";
import { PRODUCTS, CATEGORIES } from "@/lib/mock-data";
import { Product, Category } from "@/lib/types";

// TODO: reemplazar con fetch a /api/products (Prisma + Neon)
export function useProducts() {
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const categories: Category[] = CATEGORIES;

  function addProduct(product: Omit<Product, "id" | "suggestedPrice">) {
    // TODO: POST /api/products
    const category = categories.find(c => c.id === product.categoryId);
    const suggestedPrice = category
      ? product.costPrice / (1 - category.marginPercentage / 100)
      : product.sellingPrice;
    const newProduct: Product = {
      ...product,
      id: `p-${Date.now()}`,
      suggestedPrice,
    };
    setProducts(prev => [...prev, newProduct]);
  }

  function updateProduct(id: string, updates: Partial<Product>) {
    // TODO: PATCH /api/products/[id]
    setProducts(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
  }

  function deleteProduct(id: string) {
    // TODO: DELETE /api/products/[id]
    setProducts(prev => prev.filter(p => p.id !== id));
  }

  return { products, categories, addProduct, updateProduct, deleteProduct };
}
```

### `hooks/useSales.ts`
```typescript
"use client";
import { useState } from "react";
import { MOCK_SALES } from "@/lib/mock-data";
import { Sale, SaleItem } from "@/lib/types";

// TODO: reemplazar con fetch a /api/sales (Prisma + Neon)
export function useSales() {
  const [sales, setSales] = useState<Sale[]>(MOCK_SALES);

  function registerSale(
    items: SaleItem[],
    paymentMethod: Sale["paymentMethod"],
    notes?: string
  ) {
    // TODO: POST /api/sales
    const total = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const newSale: Sale = {
      id: `s-${Date.now()}`,
      items,
      total,
      paymentMethod,
      notes,
      userId: "mock-user",  // TODO: reemplazar con session.user.id de NextAuth
      createdAt: new Date(),
    };
    setSales(prev => [newSale, ...prev]);
    return newSale;
  }

  function cancelSale(id: string) {
    // TODO: PATCH /api/sales/[id] { cancelled: true }
    setSales(prev => prev.filter(s => s.id !== id));
  }

  const todaySales = sales.filter(s => {
    const today = new Date();
    const saleDate = new Date(s.createdAt);
    return saleDate.toDateString() === today.toDateString();
  });

  const todayTotal = todaySales.reduce((sum, s) => sum + s.total, 0);

  return { sales, todaySales, todayTotal, registerSale, cancelSale };
}
```

---

## Layout Principal — `app/layout.tsx`

```tsx
import type { Metadata } from "next";
import { Sora, DM_Sans } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/layout/Sidebar";

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  weight: ["400", "600", "700"],
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm",
});

export const metadata: Metadata = {
  title: "SweetStore Manager",
  description: "Sistema de administración para tienda de dulces y bebidas",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX">
      <body className={`${sora.variable} ${dmSans.variable} font-dm bg-slate-50 text-slate-900`}>
        <div className="flex h-screen overflow-hidden">
          <Sidebar />
          <main className="flex-1 overflow-y-auto">
            {/* TODO: agregar <SessionProvider> de NextAuth aquí */}
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
```

### `tailwind.config.ts` — agregar fuentes
```typescript
import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sora: ["var(--font-sora)"],
        dm:   ["var(--font-dm)"],
      },
      colors: {
        brand: {
          50:  "#FFF7ED",
          100: "#FFEDD5",
          500: "#F97316",
          600: "#EA580C",
          700: "#C2410C",
        }
      }
    },
  },
  plugins: [],
};
export default config;
```

---

## Sidebar — `components/layout/Sidebar.tsx`

```tsx
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Package, ShoppingCart,
  Tags, BarChart3, Store, LogOut
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard",  label: "Dashboard",   icon: LayoutDashboard },
  { href: "/inventario", label: "Inventario",  icon: Package },
  { href: "/ventas",     label: "Ventas",      icon: ShoppingCart },
  { href: "/precios",    label: "Precios",     icon: Tags },
  { href: "/reportes",   label: "Reportes",    icon: BarChart3 },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-60 bg-slate-900 text-slate-100 flex flex-col shrink-0 border-r border-slate-700">
      {/* Logo */}
      <div className="h-16 flex items-center gap-3 px-5 border-b border-slate-700">
        <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center">
          <Store size={16} className="text-white" />
        </div>
        <span className="font-sora font-700 text-sm tracking-tight">SweetStore</span>
      </div>

      {/* Navegación */}
      <nav className="flex-1 p-3 space-y-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
                active
                  ? "bg-brand-500 text-white font-semibold"
                  : "text-slate-400 hover:text-slate-100 hover:bg-slate-800"
              )}
            >
              <Icon size={17} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Usuario mock — TODO: reemplazar con datos de NextAuth session */}
      <div className="p-4 border-t border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center text-xs font-semibold">
            AD
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold truncate">Admin</p>
            {/* TODO: mostrar session.user.email */}
            <p className="text-xs text-slate-500 truncate">admin@tienda.com</p>
          </div>
          {/* TODO: conectar con signOut() de NextAuth */}
          <LogOut size={15} className="text-slate-500 hover:text-slate-300 cursor-pointer shrink-0" />
        </div>
      </div>
    </aside>
  );
}
```

---

## Dashboard — `app/dashboard/page.tsx`

```tsx
import { KPICard } from "@/components/dashboard/KPICard";
import { SalesChart } from "@/components/dashboard/SalesChart";
import { TopProductsChart } from "@/components/dashboard/TopProductsChart";
import { PRODUCTS, WEEKLY_SALES } from "@/lib/mock-data";
import { getStockStatus } from "@/lib/types";
import { formatMXN } from "@/lib/utils";
import { TrendingUp, Package, AlertTriangle, ShoppingBag } from "lucide-react";

export default function DashboardPage() {
  // TODO: reemplazar con queries a Neon vía Prisma
  const totalProducts = PRODUCTS.filter(p => p.active).length;
  const lowStockCount = PRODUCTS.filter(p => {
    const s = getStockStatus(p.stockQuantity, p.minStock);
    return s === "low" || s === "critical" || s === "out";
  }).length;
  const todayRevenue = 1118; // mock: suma de ventas del día
  const weekRevenue = WEEKLY_SALES.reduce((s, d) => s + d.total, 0);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="font-sora text-xl font-semibold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500 mt-0.5">Resumen del negocio</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <KPICard
          title="Ventas Hoy"
          value={formatMXN(todayRevenue)}
          change="+12% vs ayer"
          trend="up"
          icon={ShoppingBag}
          color="brand"
        />
        <KPICard
          title="Ventas Semana"
          value={formatMXN(weekRevenue)}
          change="+8% vs sem. anterior"
          trend="up"
          icon={TrendingUp}
          color="blue"
        />
        <KPICard
          title="Productos Activos"
          value={totalProducts.toString()}
          change="6 categorías"
          trend="neutral"
          icon={Package}
          color="slate"
        />
        <KPICard
          title="Alertas de Stock"
          value={lowStockCount.toString()}
          change="requieren reposición"
          trend="down"
          icon={AlertTriangle}
          color="red"
        />
      </div>

      {/* Gráficas */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2">
          <SalesChart data={WEEKLY_SALES} />
        </div>
        <div>
          <TopProductsChart />
        </div>
      </div>
    </div>
  );
}
```

### `components/dashboard/KPICard.tsx`
```tsx
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface KPICardProps {
  title: string;
  value: string;
  change: string;
  trend: "up" | "down" | "neutral";
  icon: LucideIcon;
  color: "brand" | "blue" | "slate" | "red";
}

const colorMap = {
  brand: { bg: "bg-brand-50",  icon: "text-brand-600",  badge: "text-brand-600"  },
  blue:  { bg: "bg-blue-50",   icon: "text-blue-600",   badge: "text-blue-600"   },
  slate: { bg: "bg-slate-100", icon: "text-slate-600",  badge: "text-slate-500"  },
  red:   { bg: "bg-red-50",    icon: "text-red-500",    badge: "text-red-500"    },
};

export function KPICard({ title, value, change, trend, icon: Icon, color }: KPICardProps) {
  const c = colorMap[color];
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500 font-medium">{title}</span>
        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", c.bg)}>
          <Icon size={16} className={c.icon} />
        </div>
      </div>
      <p className="font-sora text-2xl font-semibold text-slate-900">{value}</p>
      <p className={cn("text-xs font-medium", c.badge)}>{change}</p>
    </div>
  );
}
```

### `components/dashboard/SalesChart.tsx`
```tsx
"use client";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { formatMXN } from "@/lib/utils";

interface Props { data: { day: string; total: number }[] }

export function SalesChart({ data }: Props) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <h3 className="font-sora text-sm font-semibold text-slate-700 mb-4">Ventas — Últimos 7 días</h3>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#F97316" stopOpacity={0.15} />
              <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false}
                 tickFormatter={(v) => `$${v}`} width={48} />
          <Tooltip formatter={(v: number) => [formatMXN(v), "Ventas"]}
                   contentStyle={{ border: "1px solid #e2e8f0", borderRadius: 8, fontSize: 12 }} />
          <Area type="monotone" dataKey="total" stroke="#F97316" strokeWidth={2}
                fill="url(#salesGradient)" dot={{ r: 4, fill: "#F97316", stroke: "white", strokeWidth: 2 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
```

---

## Inventario — `app/inventario/page.tsx`

```tsx
"use client";
import { useState } from "react";
import { useProducts } from "@/hooks/useProducts";
import { ProductTable } from "@/components/inventario/ProductTable";
import { ProductForm } from "@/components/inventario/ProductForm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search } from "lucide-react";
import { Product } from "@/lib/types";

export default function InventarioPage() {
  const { products, categories, addProduct, updateProduct, deleteProduct } = useProducts();
  const [search, setSearch] = useState("");
  const [isFormOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase())
  );

  function handleEdit(product: Product) {
    setEditingProduct(product);
    setFormOpen(true);
  }

  function handleFormSubmit(data: Omit<Product, "id" | "suggestedPrice">) {
    if (editingProduct) {
      updateProduct(editingProduct.id, data);
    } else {
      addProduct(data);
    }
    setFormOpen(false);
    setEditingProduct(null);
  }

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-sora text-xl font-semibold">Inventario</h1>
          <p className="text-sm text-slate-500 mt-0.5">{products.length} productos registrados</p>
        </div>
        <Button onClick={() => { setEditingProduct(null); setFormOpen(true); }}
                className="bg-brand-500 hover:bg-brand-600 text-white gap-2">
          <Plus size={16} /> Nuevo Producto
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <Input placeholder="Buscar por nombre o SKU…"
               className="pl-9 text-sm" value={search}
               onChange={e => setSearch(e.target.value)} />
      </div>

      <ProductTable
        products={filtered}
        categories={categories}
        onEdit={handleEdit}
        onDelete={deleteProduct}
      />

      <ProductForm
        open={isFormOpen}
        onClose={() => { setFormOpen(false); setEditingProduct(null); }}
        onSubmit={handleFormSubmit}
        categories={categories}
        initialData={editingProduct}
      />
    </div>
  );
}
```

### `components/inventario/ProductTable.tsx`
```tsx
"use client";
import { Product, Category, getStockStatus } from "@/lib/types";
import { formatMXN, formatPct, stockStatusConfig, segmentConfig, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2 } from "lucide-react";

interface Props {
  products: Product[];
  categories: Category[];
  onEdit: (p: Product) => void;
  onDelete: (id: string) => void;
}

export function ProductTable({ products, categories, onEdit, onDelete }: Props) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200">
            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Producto</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Segmento</th>
            <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Costo</th>
            <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Precio Venta</th>
            <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Margen</th>
            <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Stock</th>
            <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {products.map(p => {
            const cat = categories.find(c => c.id === p.categoryId);
            const seg = cat ? segmentConfig[cat.segment] : null;
            const stockStatus = getStockStatus(p.stockQuantity, p.minStock);
            const stockCfg = stockStatusConfig[stockStatus];
            const margin = ((p.sellingPrice - p.costPrice) / p.sellingPrice) * 100;

            return (
              <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-800">{p.name}</p>
                  <p className="text-xs text-slate-400">{p.sku}</p>
                </td>
                <td className="px-4 py-3">
                  {seg && (
                    <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium", seg.bg, seg.text)}>
                      {seg.label}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-right text-slate-600">{formatMXN(p.costPrice)}</td>
                <td className="px-4 py-3 text-right">
                  <span className="font-semibold text-slate-800">{formatMXN(p.sellingPrice)}</span>
                  {p.priceIsManual && (
                    <span className="ml-1 text-xs text-slate-400" title="Precio manual">✎</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <span className={cn("font-semibold", margin >= 40 ? "text-emerald-600" : margin >= 25 ? "text-amber-600" : "text-red-500")}>
                    {formatPct(margin)}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  <div className="flex flex-col items-center gap-0.5">
                    <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border", stockCfg.className)}>
                      {stockCfg.label}
                    </span>
                    <span className="text-xs text-slate-400">{p.stockQuantity} {p.unit}s</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => onEdit(p)} className="h-8 w-8 p-0">
                      <Pencil size={14} className="text-slate-500" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => onDelete(p.id)} className="h-8 w-8 p-0 hover:text-red-500">
                      <Trash2 size={14} className="text-slate-500 hover:text-red-500" />
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
```

---

## Ventas (POS) — `app/ventas/page.tsx`

```tsx
"use client";
import { useState } from "react";
import { useProducts } from "@/hooks/useProducts";
import { useSales } from "@/hooks/useSales";
import { POSGrid } from "@/components/ventas/POSGrid";
import { CartPanel } from "@/components/ventas/CartPanel";
import { SaleHistory } from "@/components/ventas/SaleHistory";
import { SaleItem, Product } from "@/lib/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function VentasPage() {
  const { products, categories } = useProducts();
  const { todaySales, todayTotal, registerSale } = useSales();
  const [cartItems, setCartItems] = useState<SaleItem[]>([]);

  function addToCart(product: Product) {
    setCartItems(prev => {
      const existing = prev.find(i => i.productId === product.id);
      if (existing) {
        return prev.map(i => i.productId === product.id
          ? { ...i, quantity: i.quantity + 1 } : i);
      }
      const margin = ((product.sellingPrice - product.costPrice) / product.sellingPrice) * 100;
      return [...prev, {
        productId: product.id,
        productName: product.name,
        quantity: 1,
        unitPrice: product.sellingPrice,
        costPrice: product.costPrice,
        margin,
      }];
    });
  }

  function updateQty(productId: string, qty: number) {
    if (qty <= 0) {
      setCartItems(prev => prev.filter(i => i.productId !== productId));
    } else {
      setCartItems(prev => prev.map(i => i.productId === productId ? { ...i, quantity: qty } : i));
    }
  }

  function handleCheckout(method: "efectivo" | "tarjeta" | "transferencia", notes?: string) {
    registerSale(cartItems, method, notes);
    setCartItems([]);
  }

  return (
    <div className="p-6 h-full flex flex-col gap-5">
      <div>
        <h1 className="font-sora text-xl font-semibold">Ventas</h1>
        <p className="text-sm text-slate-500 mt-0.5">Punto de venta rápido</p>
      </div>

      <Tabs defaultValue="pos" className="flex-1 flex flex-col">
        <TabsList className="w-fit">
          <TabsTrigger value="pos">Nueva Venta</TabsTrigger>
          <TabsTrigger value="historial">Historial del Día</TabsTrigger>
        </TabsList>

        <TabsContent value="pos" className="flex-1 flex gap-4 mt-4">
          <div className="flex-1 overflow-y-auto">
            <POSGrid
              products={products.filter(p => p.active && p.stockQuantity > 0)}
              categories={categories}
              onAddToCart={addToCart}
            />
          </div>
          <CartPanel
            items={cartItems}
            onUpdateQty={updateQty}
            onCheckout={handleCheckout}
            onClear={() => setCartItems([])}
          />
        </TabsContent>

        <TabsContent value="historial" className="mt-4">
          <SaleHistory sales={todaySales} todayTotal={todayTotal} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

---

## Precios — `app/precios/page.tsx`

```tsx
"use client";
import { useState } from "react";
import { CATEGORIES, PRODUCTS } from "@/lib/mock-data";
import { Category } from "@/lib/types";
import { PriceListTable } from "@/components/precios/PriceListTable";
import { MarginConfig } from "@/components/precios/MarginConfig";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function PreciosPage() {
  const [categories, setCategories] = useState<Category[]>(CATEGORIES);

  function updateMargin(categoryId: string, newMargin: number) {
    // TODO: PATCH /api/categories/[id] { marginPercentage: newMargin }
    setCategories(prev =>
      prev.map(c => c.id === categoryId ? { ...c, marginPercentage: newMargin } : c)
    );
  }

  // Recalcular precios sugeridos con márgenes actuales
  const productsWithUpdatedPrices = PRODUCTS.map(p => {
    const cat = categories.find(c => c.id === p.categoryId);
    const margin = cat?.marginPercentage ?? 40;
    return { ...p, suggestedPrice: p.costPrice / (1 - margin / 100) };
  });

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="font-sora text-xl font-semibold">Precios y Márgenes</h1>
        <p className="text-sm text-slate-500 mt-0.5">Configura márgenes por segmento y genera listas de precios</p>
      </div>

      <Tabs defaultValue="lista">
        <TabsList>
          <TabsTrigger value="lista">Lista de Precios</TabsTrigger>
          <TabsTrigger value="margenes">Configurar Márgenes</TabsTrigger>
        </TabsList>
        <TabsContent value="lista" className="mt-4">
          <PriceListTable products={productsWithUpdatedPrices} categories={categories} />
        </TabsContent>
        <TabsContent value="margenes" className="mt-4">
          <MarginConfig categories={categories} onUpdateMargin={updateMargin} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

### `components/precios/MarginConfig.tsx`
```tsx
"use client";
import { Category } from "@/lib/types";
import { segmentConfig, formatMXN } from "@/lib/utils";

interface Props {
  categories: Category[];
  onUpdateMargin: (id: string, margin: number) => void;
}

export function MarginConfig({ categories, onUpdateMargin }: Props) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {categories.map(cat => {
        const seg = segmentConfig[cat.segment];
        // Ejemplo visual de precio sugerido con costo ficticio $10
        const exampleSuggested = 10 / (1 - cat.marginPercentage / 100);

        return (
          <div key={cat.id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${seg.bg} ${seg.text}`}>
                {seg.label}
              </span>
              <span className="font-sora text-2xl font-bold text-slate-800">{cat.marginPercentage}%</span>
            </div>

            <input
              type="range"
              min={10} max={90} step={5}
              value={cat.marginPercentage}
              onChange={e => onUpdateMargin(cat.id, Number(e.target.value))}
              className="w-full accent-brand-500"
            />

            <div className="text-xs text-slate-500 space-y-1">
              <div className="flex justify-between">
                <span>Costo ejemplo</span>
                <span className="font-medium">{formatMXN(10)}</span>
              </div>
              <div className="flex justify-between">
                <span>Precio sugerido</span>
                <span className="font-semibold text-brand-600">{formatMXN(exampleSuggested)}</span>
              </div>
              <div className="flex justify-between">
                <span>Ganancia</span>
                <span className="font-semibold text-emerald-600">{formatMXN(exampleSuggested - 10)}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
```

---

## Reportes — `app/reportes/page.tsx`

```tsx
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MarginReport } from "@/components/reportes/MarginReport";
import { RotationReport } from "@/components/reportes/RotationReport";
import { SalesReport } from "@/components/reportes/SalesReport";

export default function ReportesPage() {
  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="font-sora text-xl font-semibold">Reportes</h1>
        <p className="text-sm text-slate-500 mt-0.5">Análisis de margen, rotación y ventas</p>
      </div>

      <Tabs defaultValue="margen">
        <TabsList>
          <TabsTrigger value="margen">Mejor Margen</TabsTrigger>
          <TabsTrigger value="rotacion">Rotación</TabsTrigger>
          <TabsTrigger value="ventas">Ventas</TabsTrigger>
        </TabsList>
        <TabsContent value="margen"  className="mt-4"><MarginReport /></TabsContent>
        <TabsContent value="rotacion" className="mt-4"><RotationReport /></TabsContent>
        <TabsContent value="ventas"  className="mt-4"><SalesReport /></TabsContent>
      </Tabs>
    </div>
  );
}
```

### `components/reportes/RotationReport.tsx`
```tsx
import { PRODUCTS, CATEGORIES } from "@/lib/mock-data";
import { getStockStatus } from "@/lib/types";
import { segmentConfig, cn } from "@/lib/utils";

// Mock: días sin movimiento (luego viene de sale_items agrupados por fecha)
const MOCK_DAYS_WITHOUT_SALE: Record<string, number> = {
  "p-01": 1, "p-02": 3, "p-03": 2, "p-04": 5,
  "p-05": 18, "p-06": 1, "p-07": 0, "p-08": 12,
  "p-09": 1, "p-10": 14, "p-11": 7, "p-12": 2,
};

function rotationColor(days: number, outOfStock: boolean) {
  if (outOfStock) return "bg-slate-100 text-slate-500 border-slate-200";
  if (days <= 3)  return "bg-emerald-100 text-emerald-700 border-emerald-200";
  if (days <= 7)  return "bg-amber-100 text-amber-700 border-amber-200";
  return "bg-red-100 text-red-700 border-red-200";
}

function rotationLabel(days: number, outOfStock: boolean) {
  if (outOfStock) return "Sin stock";
  if (days <= 3)  return "Buena rotación";
  if (days <= 7)  return "Rotación media";
  return "Baja rotación";
}

export function RotationReport() {
  const sorted = [...PRODUCTS].sort((a, b) =>
    (MOCK_DAYS_WITHOUT_SALE[b.id] ?? 0) - (MOCK_DAYS_WITHOUT_SALE[a.id] ?? 0)
  );

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <h3 className="font-sora text-sm font-semibold">Rotación de Inventario</h3>
        <div className="flex gap-2 text-xs">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">● Buena</span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">● Media</span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700">● Baja</span>
        </div>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-100">
            <th className="text-left px-5 py-2.5 text-xs font-semibold text-slate-500 uppercase">Producto</th>
            <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase">Segmento</th>
            <th className="text-center px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase">Días sin venta</th>
            <th className="text-center px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase">Stock</th>
            <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase">Estado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {sorted.map(p => {
            const cat = CATEGORIES.find(c => c.id === p.categoryId);
            const seg = cat ? segmentConfig[cat.segment] : null;
            const days = MOCK_DAYS_WITHOUT_SALE[p.id] ?? 0;
            const outOfStock = p.stockQuantity === 0;
            const color = rotationColor(days, outOfStock);
            const label = rotationLabel(days, outOfStock);

            return (
              <tr key={p.id} className="hover:bg-slate-50/50">
                <td className="px-5 py-3 font-medium text-slate-800">{p.name}</td>
                <td className="px-4 py-3">
                  {seg && <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", seg.bg, seg.text)}>{seg.label}</span>}
                </td>
                <td className="px-4 py-3 text-center font-semibold text-slate-700">{outOfStock ? "—" : days}</td>
                <td className="px-4 py-3 text-center text-slate-600">{p.stockQuantity} uds</td>
                <td className="px-4 py-3">
                  <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border", color)}>
                    {label}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
```

---

## Preparación para Base de Datos

Todos los hooks están marcados con comentarios `TODO:`. Al conectar Neon + Prisma:

```typescript
// ANTES (mock):
const [products, setProducts] = useState<Product[]>(PRODUCTS);

// DESPUÉS (con DB):
const { data: products, mutate } = useSWR<Product[]>("/api/products", fetcher);
// O con React Query:
const { data: products } = useQuery({ queryKey: ["products"], queryFn: () => fetch("/api/products").then(r => r.json()) });
```

Las rutas API quedarán en `app/api/`:
```
app/api/
├── products/
│   ├── route.ts          # GET, POST
│   └── [id]/route.ts     # PATCH, DELETE
├── sales/
│   ├── route.ts          # GET, POST
│   └── [id]/route.ts     # PATCH (cancelar)
├── categories/
│   └── route.ts          # GET, PATCH (márgenes)
└── reports/
    ├── margin/route.ts
    ├── rotation/route.ts
    └── sales/route.ts
```

---

## Preparación para Autenticación

El usuario mock está en cada hook y componente marcado con `// TODO:`. Al agregar NextAuth:

```typescript
// En cada route.ts de la API:
import { auth } from "@/auth";
const session = await auth();
if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

// En layout.tsx:
import { SessionProvider } from "next-auth/react";
<SessionProvider>{children}</SessionProvider>

// En Sidebar.tsx (reemplazar bloque de usuario mock):
const { data: session } = useSession();
// session.user.name, session.user.email, session.user.image
```

---

## Comandos para Iniciar

```bash
# 1. Crear el proyecto
npx create-next-app@latest sweetstore --typescript --tailwind --eslint --app
cd sweetstore

# 2. Instalar dependencias UI
npx shadcn@latest init
npx shadcn@latest add card table badge button input select dialog sheet tabs

# 3. Instalar dependencias de gráficas e íconos
npm install recharts lucide-react clsx tailwind-merge

# 4. Copiar estructura de archivos según este documento

# 5. Correr en desarrollo
npm run dev
```
