import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { StockStatus } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatMXN(amount: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatPct(value: number): string {
  return `${value.toFixed(1)}%`;
}

export const stockStatusConfig: Record<StockStatus, { label: string; className: string }> = {
  ok:       { label: "Normal",   className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  low:      { label: "Bajo",     className: "bg-amber-100 text-amber-700 border-amber-200" },
  critical: { label: "Crítico",  className: "bg-orange-100 text-orange-700 border-orange-200" },
  out:      { label: "Agotado",  className: "bg-red-100 text-red-700 border-red-200" },
};

export const segmentConfig = {
  dulces_sueltos: { label: "Dulces Sueltos", bg: "bg-amber-100",   text: "text-amber-800"   },
  chocolates:     { label: "Chocolates",     bg: "bg-stone-100",   text: "text-stone-800"   },
  galletas:       { label: "Galletas",       bg: "bg-orange-100",  text: "text-orange-800"  },
  refrescos:      { label: "Refrescos",      bg: "bg-blue-100",    text: "text-blue-800"    },
  botanas:        { label: "Botanas",        bg: "bg-red-100",     text: "text-red-800"     },
  snacks:         { label: "Snacks",         bg: "bg-emerald-100", text: "text-emerald-800" },
};

/**
 * Helper para obtener la config de segmento con fallback
 * Maneja tanto claves enum como UUIDs (retorna fallback para UUIDs)
 */
export function getSegmentConfig(segmentId?: string) {
  if (!segmentId) {
    return { label: "Sin categoría", bg: "bg-slate-100", text: "text-slate-700" };
  }
  return segmentConfig[segmentId as keyof typeof segmentConfig] ?? 
         { label: "Sin categoría", bg: "bg-slate-100", text: "text-slate-700" };
}

/**
 * Genera un SKU automáticamente basado en las primeras 3 letras del nombre
 * Formato: ABC-001, ABC-002, etc.
 * @param name - Nombre del producto
 * @param existingSkus - Array de SKUs existentes para determinar el siguiente número
 * @returns SKU generado automáticamente
 */
export function generateSKU(name: string, existingSkus: string[] = []): string {
  if (!name || name.length < 3) return "";
  
  // Tomar las primeras 3 letras y convertir a mayúsculas
  const prefix = name.substring(0, 3).toUpperCase();
  
  // Extraer todos los números de SKUs que tengan el mismo prefijo
  const matchingSKUs = existingSkus
    .filter(sku => sku.startsWith(prefix))
    .map(sku => {
      const match = sku.match(new RegExp(`^${prefix}-(\\d+)$`));
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter(num => !isNaN(num));
  
  // Obtener el siguiente número
  const nextNumber = matchingSKUs.length > 0 ? Math.max(...matchingSKUs) + 1 : 1;
  
  // Formatear con ceros a la izquierda (001, 002, etc)
  return `${prefix}-${String(nextNumber).padStart(3, '0')}`;
}

/**
 * Valida si un SKU es único (no existe en la lista de SKUs existentes)
 * Excluye el SKU actual (para cuando se está editando)
 * @param sku - SKU a validar
 * @param existingSkus - Array de SKUs existentes
 * @param currentSku - SKU actual (se excluye de la validación)
 * @returns true si el SKU es único, false si ya existe
 */
export function isSkuUnique(sku: string, existingSkus: string[] = [], currentSku?: string): boolean {
  if (!sku) return false;
  
  // Si es edición, excluir el SKU actual de la validación
  const skusToCheck = currentSku 
    ? existingSkus.filter(s => s !== currentSku)
    : existingSkus;
  
  return !skusToCheck.includes(sku.toUpperCase());
}

/**
 * Formatea un SKU a mayúsculas y valida el formato
 * @param sku - SKU a formatear
 * @returns SKU formateado
 */
export function formatSKU(sku: string): string {
  return sku.toUpperCase().trim();
}
