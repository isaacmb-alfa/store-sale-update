"use client";
import { Product, Category } from "@/lib/types";
import { formatMXN, getSegmentConfig, cn } from "@/lib/utils";
import { ShoppingCart } from "lucide-react";

interface Props {
  products: Product[];
  categories: Category[];
  onAddToCart: (product: Product) => void;
}

export function POSGrid({ products, categories, onAddToCart }: Props) {
  if (products.length === 0) {
    return (
      <div className="flex items-center justify-center h-40 text-sm text-slate-400">
        No hay productos disponibles con stock
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
      {products.map(p => {
        const cat = categories.find(c => c.id === p.categoryId);
        const seg = getSegmentConfig(cat?.segmentId);

        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onAddToCart(p)}
            className="bg-white border border-slate-200 rounded-xl p-4 text-left hover:border-brand-blue hover:shadow-sm transition-all group focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
            aria-label={`Agregar ${p.name} (${formatMXN(p.sellingPrice)}) al carrito`}
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              {seg && (
                <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", seg.bg, seg.text)}>
                  {seg.label}
                </span>
              )}
              <ShoppingCart size={14} className="text-slate-300 group-hover:text-brand-blue transition-colors shrink-0 mt-0.5" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-slate-800 leading-tight mb-1">{p.name}</p>
            <p className="text-xs text-slate-400 mb-2">{p.sku}</p>
            <p className="font-sora text-lg font-bold text-brand-600">{formatMXN(p.sellingPrice)}</p>
            <p className="text-xs text-slate-400 mt-1">{p.stockQuantity} en stock</p>
          </button>
        );
      })}
    </div>
  );
}
