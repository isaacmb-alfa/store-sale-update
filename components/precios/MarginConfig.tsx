"use client";
import { Category } from "@/lib/types";
import { getSegmentConfig, formatMXN, cn } from "@/lib/utils";

interface Props {
  categories: Category[];
  onUpdateMargin: (id: string, margin: number) => void;
}

export function MarginConfig({ categories, onUpdateMargin }: Props) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {categories.map(cat => {
        const seg = getSegmentConfig(cat.segmentId);
        const exampleSuggested = 10 / (1 - cat.marginPercentage);
        const marginPercentageDisplay = (cat.marginPercentage * 100).toFixed(0);

        return (
          <div key={cat.id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className={cn("inline-flex px-2 py-0.5 rounded-full text-xs font-semibold", seg.bg, seg.text)}>
                {seg.label}
              </span>
              <span className="font-sora text-2xl font-bold text-slate-800">{marginPercentageDisplay}%</span>
            </div>

            <input
              type="range"
              min={0.1}
              max={0.9}
              step={0.05}
              value={cat.marginPercentage}
              onChange={e => onUpdateMargin(cat.id, parseFloat(e.target.value))}
              className="w-full accent-brand-blue"
              aria-label={`Margen para ${seg.label}`}
            />

            <div className="text-xs text-slate-500 space-y-1.5">
              <div className="flex justify-between">
                <span>Costo ejemplo</span>
                <span className="font-medium text-slate-700">{formatMXN(10)}</span>
              </div>
              <div className="flex justify-between">
                <span>Precio sugerido</span>
                <span className="font-semibold text-brand-600">{formatMXN(exampleSuggested)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-1.5">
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
