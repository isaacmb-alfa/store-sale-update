"use client";

import { useEffect, useState } from "react";
import { formatMXN, cn } from "@/lib/utils";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  Package, 
  TrendingUp, 
  DollarSign, 
  Percent, 
  ArrowUpRight 
} from "lucide-react";

interface ProductSummary {
  id: string;
  name: string;
  sku: string | null;
  quantitySold: number;
  revenue: number;
  marginTotal: number;
}

export function ProductsSummaryTable() {
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/reports/details/products")
      .then((res) => res.json())
      .then((data) => setProducts(data.products || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-blue"></div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
      <Table>
        <TableHeader className="bg-slate-50/50">
          <TableRow>
            <TableHead className="font-bold text-slate-400 text-[10px] uppercase tracking-widest">
              <div className="flex items-center gap-2">
                <Package className="w-3 h-3 text-brand-blue" /> Producto
              </div>
            </TableHead>
            <TableHead className="text-center font-bold text-slate-400 text-[10px] uppercase tracking-widest">
              Cant. Vendida
            </TableHead>
            <TableHead className="text-right font-bold text-slate-400 text-[10px] uppercase tracking-widest">
              <div className="flex items-center justify-end gap-2">
                <DollarSign className="w-3 h-3 text-brand-blue" /> Ingresos
              </div>
            </TableHead>
            <TableHead className="text-right font-bold text-slate-400 text-[10px] uppercase tracking-widest">
              <div className="flex items-center justify-end gap-2 text-emerald-600">
                <TrendingUp className="w-3 h-3" /> Utilidad Estimada
              </div>
            </TableHead>
            <TableHead className="text-right font-bold text-slate-400 text-[10px] uppercase tracking-widest">
              <div className="flex items-center justify-end gap-2">
                <Percent className="w-3 h-3 text-brand-blue" /> Margen Promedio
              </div>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="h-32 text-center text-slate-400">
                No hay ventas de productos registradas
              </TableCell>
            </TableRow>
          ) : (
            products.map((product) => {
              const marginPercent = (product.marginTotal / product.revenue) * 100;
              return (
                <TableRow key={product.id} className="hover:bg-slate-50/50 transition-colors group">
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-slate-900 leading-tight">
                        {product.name}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {product.sku || "N/A"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="font-sora font-semibold text-slate-700">{product.quantitySold}</span>
                    <span className="text-[10px] text-slate-400 ml-1 uppercase font-bold">uds</span>
                  </TableCell>
                  <TableCell className="text-right font-sora font-medium text-slate-600">
                    {formatMXN(product.revenue)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end text-emerald-600">
                      <span className="font-sora font-bold">{formatMXN(product.marginTotal)}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className={cn(
                      "inline-flex items-center gap-1 text-[11px] font-black px-2 py-0.5 rounded-full",
                      marginPercent > 30 ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"
                    )}>
                      {marginPercent.toFixed(1)}% <Percent className="w-2 h-2" />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
