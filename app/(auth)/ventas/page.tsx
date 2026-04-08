"use client";

import dynamic from "next/dynamic";

// Cargar dinámicamente para evitar problemas con SSR y asegurar que el carrito/pos use window si es necesario
const VentasPOS = dynamic(
  () => import("./components/VentasPOS").then((mod) => mod.VentasPOS),
  { ssr: false }
);

export default function VentasPage() {
  return (
    <div className="h-[calc(100vh-64px)] overflow-hidden flex flex-col p-6 pt-8 space-y-4">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Ventas (POS)</h1>
          <p className="text-sm text-slate-500 mt-2">Escanea códigos de barras o selecciona productos manualmente</p>
        </div>
        
        <div className="bg-emerald-50 px-4 py-2 rounded-xl flex items-center gap-3 border border-emerald-100">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-bold text-emerald-700">MODO TERMINAL ACTIVO</span>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <VentasPOS />
      </div>
    </div>
  );
}
