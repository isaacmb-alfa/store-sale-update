export interface Segment {
  id: string;
  name: string;
  slug: string;
  color: string;
  textColor: string;
  description?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  segmentId: string;
  marginPercentage: number;
  description?: string;
  productCount?: number;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  categoryId: string;
  categoryName?: string;
  segmentId?: string;
  segmentName?: string;
  costPrice: number;
  sellingPrice: number;
  suggestedPrice: number;
  stockQuantity: number;
  minStock: number;
  unit: "pieza" | "litro" | "gramo" | "caja";
  active: boolean;
  barcode?: string;
  priceIsManual: boolean;
}

export type StockStatus = "ok" | "low" | "critical" | "out";

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  margin: number;
}

export interface Sale {
  id: string;
  items: SaleItem[];
  total: number;
  paymentMethod: "efectivo" | "tarjeta" | "transferencia";
  notes?: string;
  createdAt: Date;
  userId: string;
}

export interface MarginConfig {
  segment: Segment;
  percentage: number;
}

export function calcSuggestedPrice(cost: number, marginPct: number): number {
  if (marginPct >= 1) return cost; // Si margen es >= 100% (1.00), no calcular
  return cost / (1 - marginPct);
}

export function getStockStatus(qty: number, min: number): StockStatus {
  if (qty === 0) return "out";
  if (qty <= min * 0.5) return "critical";
  if (qty <= min) return "low";
  return "ok";
}
