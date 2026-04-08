import { PRODUCTS, CATEGORIES } from "@/lib/mock-data";
import { formatMXN, formatPct, getSegmentConfig, cn } from "@/lib/utils";

export function MarginReport() {
  const productsWithMargin = PRODUCTS.map(p => {
    const cat = CATEGORIES.find(c => c.id === p.categoryId);
    const seg = getSegmentConfig(cat?.segmentId);
    const margin = ((p.sellingPrice - p.costPrice) / p.sellingPrice) * 100;
    const profit = (p.sellingPrice - p.costPrice);
    return { ...p, margin, profit, seg };
  }).sort((a, b) => b.margin - a.margin);

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100">
        <h3 className="font-sora text-sm font-semibold text-slate-800">Productos por Margen</h3>
        <p className="text-xs text-slate-500 mt-0.5">Ordenados de mayor a menor margen de ganancia</p>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-100">
            <th className="text-left px-5 py-2.5 text-xs font-semibold text-slate-500 uppercase">Producto</th>
            <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase">Segmento</th>
            <th className="text-right px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase">Costo</th>
            <th className="text-right px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase">Precio</th>
            <th className="text-right px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase">Ganancia/u</th>
            <th className="text-right px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase">Margen</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {productsWithMargin.map((p, idx) => (
            <tr key={p.id} className="hover:bg-slate-50/50">
              <td className="px-5 py-3">
                <div className="flex items-center gap-2">
                  <span className={cn("text-xs font-bold w-5 text-center", idx < 3 ? "text-brand-500" : "text-slate-400")}>
                    #{idx + 1}
                  </span>
                  <span className="font-medium text-slate-800">{p.name}</span>
                </div>
              </td>
              <td className="px-4 py-3">
                {p.seg && (
                  <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", p.seg.bg, p.seg.text)}>
                    {p.seg.label}
                  </span>
                )}
              </td>
              <td className="px-4 py-3 text-right text-slate-500">{formatMXN(p.costPrice)}</td>
              <td className="px-4 py-3 text-right font-semibold text-slate-800">{formatMXN(p.sellingPrice)}</td>
              <td className="px-4 py-3 text-right text-emerald-600 font-semibold">{formatMXN(p.profit)}</td>
              <td className="px-4 py-3 text-right">
                <span className={cn(
                  "font-bold text-sm",
                  p.margin >= 50 ? "text-emerald-600" : p.margin >= 35 ? "text-amber-600" : "text-red-500"
                )}>
                  {formatPct(p.margin)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
