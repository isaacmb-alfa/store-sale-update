import { PRODUCTS, CATEGORIES } from "@/lib/mock-data";
import { getStockStatus } from "@/lib/types";
import { getSegmentConfig, cn } from "@/lib/utils";

const MOCK_DAYS_WITHOUT_SALE: Record<string, number> = {
  "p-01": 1,  "p-02": 3,  "p-03": 2,  "p-04": 5,
  "p-05": 18, "p-06": 1,  "p-07": 0,  "p-08": 12,
  "p-09": 1,  "p-10": 14, "p-11": 7,  "p-12": 2,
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
        <div>
          <h3 className="font-sora text-sm font-semibold text-slate-800">Rotación de Inventario</h3>
          <p className="text-xs text-slate-500 mt-0.5">Ordenado por días sin venta (mayor primero)</p>
        </div>
        <div className="flex gap-2 text-xs">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700"><span aria-hidden="true">●</span> Buena</span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700"><span aria-hidden="true">●</span> Media</span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700"><span aria-hidden="true">●</span> Baja</span>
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
            const seg = getSegmentConfig(cat?.segmentId);
            const days = MOCK_DAYS_WITHOUT_SALE[p.id] ?? 0;
            const outOfStock = p.stockQuantity === 0;
            const color = rotationColor(days, outOfStock);
            const label = rotationLabel(days, outOfStock);

            return (
              <tr key={p.id} className="hover:bg-slate-50/50">
                <td className="px-5 py-3 font-medium text-slate-800">{p.name}</td>
                <td className="px-4 py-3">
                  {seg && (
                    <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", seg.bg, seg.text)}>
                      {seg.label}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-center font-semibold text-slate-700">
                  {outOfStock ? "—" : days}
                </td>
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
