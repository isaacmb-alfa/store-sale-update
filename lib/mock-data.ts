import { Category, Product, Sale } from "./types";

export const CATEGORIES: Category[] = [
  { id: "cat-1", name: "Dulces Sueltos",  slug: "dulces-sueltos",  segmentId: "seg-1", marginPercentage: 0.7 },
  { id: "cat-2", name: "Chocolates",      slug: "chocolates",      segmentId: "seg-3", marginPercentage: 0.4 },
  { id: "cat-3", name: "Galletas",        slug: "galletas",        segmentId: "seg-1", marginPercentage: 0.45 },
  { id: "cat-4", name: "Refrescos",       slug: "refrescos",       segmentId: "seg-2", marginPercentage: 0.3 },
  { id: "cat-5", name: "Botanas",         slug: "botanas",         segmentId: "seg-1", marginPercentage: 0.5 },
  { id: "cat-6", name: "Snacks",          slug: "snacks",          segmentId: "seg-1", marginPercentage: 0.55 },
];

export const PRODUCTS: Product[] = [
  { id: "p-01", name: "Paleta Payaso",      sku: "DUL-001", categoryId: "cat-1", costPrice: 2.5,  sellingPrice: 5,  suggestedPrice: 8.33,  stockQuantity: 120, minStock: 30, unit: "pieza", active: true,  priceIsManual: true },
  { id: "p-02", name: "Gomitas Ositos",     sku: "DUL-002", categoryId: "cat-1", costPrice: 1.8,  sellingPrice: 5,  suggestedPrice: 6.00,  stockQuantity: 8,   minStock: 20, unit: "pieza", active: true,  priceIsManual: true },
  { id: "p-03", name: "Snickers",           sku: "CHO-001", categoryId: "cat-2", costPrice: 12,   sellingPrice: 18, suggestedPrice: 20.00, stockQuantity: 45,  minStock: 15, unit: "pieza", active: true,  priceIsManual: false },
  { id: "p-04", name: "Kinder Sorpresa",    sku: "CHO-002", categoryId: "cat-2", costPrice: 18,   sellingPrice: 28, suggestedPrice: 30.00, stockQuantity: 22,  minStock: 10, unit: "pieza", active: true,  priceIsManual: false },
  { id: "p-05", name: "Oreo Original",      sku: "GAL-001", categoryId: "cat-3", costPrice: 14,   sellingPrice: 22, suggestedPrice: 25.45, stockQuantity: 0,   minStock: 12, unit: "pieza", active: true,  priceIsManual: false },
  { id: "p-06", name: "Marías Gamesa",      sku: "GAL-002", categoryId: "cat-3", costPrice: 10,   sellingPrice: 16, suggestedPrice: 18.18, stockQuantity: 67,  minStock: 20, unit: "pieza", active: true,  priceIsManual: false },
  { id: "p-07", name: "Coca-Cola 600ml",    sku: "REF-001", categoryId: "cat-4", costPrice: 13,   sellingPrice: 18, suggestedPrice: 18.57, stockQuantity: 34,  minStock: 24, unit: "pieza", active: true,  priceIsManual: false },
  { id: "p-08", name: "Agua Ciel 1L",       sku: "REF-002", categoryId: "cat-4", costPrice: 7,    sellingPrice: 12, suggestedPrice: 10.00, stockQuantity: 6,   minStock: 24, unit: "pieza", active: true,  priceIsManual: true },
  { id: "p-09", name: "Sabritas Sal 45g",   sku: "BOT-001", categoryId: "cat-5", costPrice: 8,    sellingPrice: 14, suggestedPrice: 16.00, stockQuantity: 53,  minStock: 20, unit: "pieza", active: true,  priceIsManual: false },
  { id: "p-10", name: "Ruffles Queso 45g",  sku: "BOT-002", categoryId: "cat-5", costPrice: 8,    sellingPrice: 14, suggestedPrice: 16.00, stockQuantity: 3,   minStock: 20, unit: "pieza", active: true,  priceIsManual: false },
  { id: "p-11", name: "Barra Nature Valley",sku: "SNA-001", categoryId: "cat-6", costPrice: 16,   sellingPrice: 26, suggestedPrice: 35.56, stockQuantity: 18,  minStock: 10, unit: "pieza", active: true,  priceIsManual: false },
  { id: "p-12", name: "Cacahuates Japones", sku: "SNA-002", categoryId: "cat-6", costPrice: 9,    sellingPrice: 18, suggestedPrice: 20.00, stockQuantity: 41,  minStock: 15, unit: "pieza", active: true,  priceIsManual: false },
];

export const MOCK_SALES: Sale[] = [
  {
    id: "s-001", total: 72, paymentMethod: "efectivo", userId: "mock-user",
    createdAt: new Date(Date.now() - 1000 * 60 * 30),
    items: [
      { productId: "p-07", productName: "Coca-Cola 600ml", quantity: 2, unitPrice: 18, costPrice: 13, margin: 27.78 },
      { productId: "p-09", productName: "Sabritas Sal 45g", quantity: 2, unitPrice: 14, costPrice: 8,  margin: 42.86 },
      { productId: "p-01", productName: "Paleta Payaso",    quantity: 4, unitPrice: 5,  costPrice: 2.5, margin: 50 },
    ],
  },
  {
    id: "s-002", total: 46, paymentMethod: "tarjeta", userId: "mock-user",
    createdAt: new Date(Date.now() - 1000 * 60 * 90),
    items: [
      { productId: "p-03", productName: "Snickers",       quantity: 1, unitPrice: 18, costPrice: 12, margin: 33.33 },
      { productId: "p-08", productName: "Agua Ciel 1L",   quantity: 2, unitPrice: 12, costPrice: 7,  margin: 41.67 },
      { productId: "p-06", productName: "Marías Gamesa",  quantity: 1, unitPrice: 16, costPrice: 10, margin: 37.5 },
    ],
  },
];

export const WEEKLY_SALES = [
  { day: "Lun", total: 480,  transactions: 18 },
  { day: "Mar", total: 620,  transactions: 24 },
  { day: "Mié", total: 390,  transactions: 15 },
  { day: "Jue", total: 710,  transactions: 28 },
  { day: "Vie", total: 950,  transactions: 36 },
  { day: "Sáb", total: 1240, transactions: 47 },
  { day: "Dom", total: 860,  transactions: 33 },
];

export const TOP_PRODUCTS_DATA = [
  { name: "Coca-Cola 600ml", sold: 94, revenue: 1692 },
  { name: "Sabritas Sal",    sold: 78, revenue: 1092 },
  { name: "Paleta Payaso",   sold: 63, revenue: 315  },
  { name: "Snickers",        sold: 45, revenue: 810  },
  { name: "Oreo Original",   sold: 38, revenue: 836  },
];
