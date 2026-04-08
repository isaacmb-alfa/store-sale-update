"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SalesTable } from "../components/SalesTable";
import { ProductsSummaryTable } from "../components/ProductsSummaryTable";
import { MovementsTable } from "../components/MovementsTable";
import { 
  FileText, 
  PackageSearch, 
  ArrowLeftRight, 
  ChevronLeft,
  Download
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

// Importación dinámica para evitar errores con jsPDF durante el build
const PDFDownloadButton = dynamic(
  () => import("../components/PDFDownloadButton").then(mod => mod.PDFDownloadButton),
  { 
    ssr: false,
    loading: () => (
      <Button variant="outline" className="rounded-xl border-slate-200 bg-white font-bold text-slate-600 shadow-sm">
        <Download className="w-4 h-4 mr-2" /> Descargar reporte
      </Button>
    )
  }
);

interface SalesData {
  sales: any[];
  filter?: {
    dateFrom?: string;
    dateTo?: string;
    productId?: string;
    productName?: string;
  };
}

export default function DetallesReportePage() {
  const [salesData, setSalesData] = useState<SalesData>({ sales: [] });

  return (
    <div className="p-6 pt-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-slate-400 hover:text-slate-600 transition-colors mb-2">
            <Link href="/reportes" className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider">
              <ChevronLeft className="w-3 h-3" /> Volver a Reportes
            </Link>
          </div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900 font-sora">
            Detalles de Operación
          </h1>
          <p className="text-slate-500 text-sm">
            Auditoría detallada de ventas, movimientos de stock y consolidado de productos.
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <PDFDownloadButton salesData={salesData} />
        </div>
      </div>

      {/* Tabs Section */}
      <Tabs defaultValue="sales" className="w-full space-y-6">
        <div className="bg-white p-1.5 rounded-2xl border border-slate-200 inline-flex shadow-sm">
          <TabsList className="bg-transparent h-12 gap-1 px-1">
            <TabsTrigger 
              value="sales" 
              className="rounded-xl px-6 h-9 data-[state=active]:bg-brand-blue data-[state=active]:text-white data-[state=active]:shadow-lg font-bold text-xs uppercase tracking-widest transition-all"
            >
              <FileText className="w-4 h-4 mr-2" /> Ventas
            </TabsTrigger>
            <TabsTrigger 
              value="products"
              className="rounded-xl px-6 h-9 data-[state=active]:bg-brand-blue data-[state=active]:text-white data-[state=active]:shadow-lg font-bold text-xs uppercase tracking-widest transition-all"
            >
              <PackageSearch className="w-4 h-4 mr-2" /> Productos
            </TabsTrigger>
            <TabsTrigger 
              value="movements"
              className="rounded-xl px-6 h-9 data-[state=active]:bg-brand-blue data-[state=active]:text-white data-[state=active]:shadow-lg font-bold text-xs uppercase tracking-widest transition-all"
            >
              <ArrowLeftRight className="w-4 h-4 mr-2" /> Movimientos
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="sales" className="animate-in fade-in zoom-in-95 duration-300 outline-none">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight">Registro de Ventas Recientes</h2>
              <span className="text-[10px] font-bold text-slate-400 uppercase bg-slate-100 px-2 py-1 rounded-full">Últimos 30 días</span>
            </div>
            <SalesTable onDataChange={setSalesData} />
          </div>
        </TabsContent>

        <TabsContent value="products" className="animate-in fade-in zoom-in-95 duration-300 outline-none">
           <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight">Concentrado de Productos Vendidos</h2>
              <span className="text-[10px] font-bold text-slate-400 uppercase bg-slate-100 px-2 py-1 rounded-full">Consolidado Mensual</span>
            </div>
            <ProductsSummaryTable />
          </div>
        </TabsContent>

        <TabsContent value="movements" className="animate-in fade-in zoom-in-95 duration-300 outline-none">
           <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight">Kardex de Entradas y Salidas</h2>
              <span className="text-[10px] font-bold text-slate-400 uppercase bg-slate-100 px-2 py-1 rounded-full">Flujo de Inventario</span>
            </div>
            <MovementsTable />
          </div>
        </TabsContent>
      </Tabs>

      {/* Visual Footer Tip */}
      <div className="bg-brand-blue rounded-2xl p-6 text-white overflow-hidden relative group">
        <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform duration-700">
          <FileText className="w-24 h-24" />
        </div>
        <div className="relative z-10 space-y-2">
          <h3 className="font-black text-lg uppercase tracking-tight">Tips de Auditoría</h3>
          <p className="text-white/70 text-sm max-w-xl">
            Recuerda que todos los movimientos marcados como <span className="text-brand-yellow font-bold">AJUSTE</span> deben tener un motivo claro para mantener la integridad de los inventarios. Las ventas registradas aquí ya incluyen el desglose de utilidad bruta estimada.
          </p>
        </div>
      </div>
    </div>
  );
}
