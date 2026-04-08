"use client";
import { Product, Category } from "@/lib/types";
import { formatMXN, formatPct, getSegmentConfig, cn } from "@/lib/utils";
import { Edit3 } from "lucide-react";

interface Props {
  products: Product[];
  categories: Category[];
}

export function PriceListTable({ products, categories }: Props) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200">
            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Producto</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Segmento</th>
            <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Costo</th>
            <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Precio Actual</th>
            <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Precio Sugerido</th>
            <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Margen Actual</th>
            <th className="text-center px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Estado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {products.map(p => {
            const cat = categories.find(c => c.id === p.categoryId);
            const seg = getSegmentConfig(cat?.segmentId);
            const marginActual = ((p.sellingPrice - p.costPrice) / p.sellingPrice) * 100;
            const diff = p.sellingPrice - p.suggestedPrice;
            const isUnder = diff < -0.5;
            const isOver  = diff > 0.5;

            return (
              <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-800">{p.name}</p>
                  <p className="text-xs text-slate-400">{p.sku}</p>
                </td>
                <td className="px-4 py-3">
                  {seg && (
                    <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", seg.bg, seg.text)}>
                      {seg.label}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-right text-slate-600">{formatMXN(p.costPrice)}</td>
                <td className="px-4 py-3 text-right font-semibold text-slate-800">
                  {formatMXN(p.sellingPrice)}
                  {p.priceIsManual && (
                    <Edit3 size={14} className="inline-block ml-1 text-slate-400" aria-hidden="true" />
                  )}
                </td>
                <td className="px-4 py-3 text-right text-brand-600 font-semibold">
                  {formatMXN(p.suggestedPrice)}
                </td>
                <td className="px-4 py-3 text-right">
                  <span className={cn("font-semibold", marginActual >= 40 ? "text-emerald-600" : marginActual >= 25 ? "text-amber-600" : "text-red-500")}>
                    {formatPct(marginActual)}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  {isUnder ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                      Bajo sugerido
                    </span>
                  ) : isOver ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                      Sobre sugerido
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
                      En rango
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
