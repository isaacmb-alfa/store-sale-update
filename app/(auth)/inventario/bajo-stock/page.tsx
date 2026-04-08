"use client";

import { useState, useEffect } from "react";
import { ArrowLeft, AlertTriangle, TrendingDown, Package, Warehouse } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { formatMXN } from "@/lib/utils";
import { Loader2 } from "lucide-react";

interface LowStockProduct {
  id: string;
  name: string;
  sku: string;
  categoryName: string;
  segmentName: string;
  costPrice: number;
  sellingPrice: number;
  stockQuantity: number;
  minStock: number;
  unit: string;
  deficitQuantity: number;
}

interface LowStockData {
  products: LowStockProduct[];
  count: number;
}

export default function StockBajoPage() {
  const router = useRouter();
  const [data, setData] = useState<LowStockData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchLowStockProducts() {
      try {
        const response = await fetch("/api/products/low-stock");
        if (!response.ok) throw new Error("Failed to fetch low stock products");
        const json = await response.json();
        setData(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error desconocido");
      } finally {
        setIsLoading(false);
      }
    }
    fetchLowStockProducts();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="w-8 h-8 animate-spin text-brand-blue" />
          <p className="text-slate-500 font-medium">Cargando productos...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 pt-8 max-w-6xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-red-700">
          <p className="font-semibold">Error al cargar productos con stock bajo</p>
          <p className="text-sm mt-2">{error}</p>
        </div>
      </div>
    );
  }

  const products = data?.products || [];

  return (
    <div className="p-6 pt-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.back()}
            className="rounded-lg"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Atrás
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-8 h-8 text-red-500" />
              Productos con Stock Bajo
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Gestiona los productos que necesitan reabastecimiento
            </p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 font-medium">Total Productos</p>
              <p className="text-2xl font-bold text-slate-900 mt-2">{products.length}</p>
            </div>
            <Package className="w-8 h-8 text-red-500 opacity-20" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 font-medium">Unidades Faltantes</p>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {products.reduce((sum, p) => sum + p.deficitQuantity, 0)}
              </p>
            </div>
            <TrendingDown className="w-8 h-8 text-red-500 opacity-20" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 font-medium">Inversión Necesaria</p>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {formatMXN(
                  products.reduce((sum, p) => sum + p.costPrice * p.deficitQuantity, 0)
                )}
              </p>
            </div>
            <Warehouse className="w-8 h-8 text-orange-500 opacity-20" />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {products.length === 0 ? (
          <div className="p-12 text-center">
            <Package className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">
              ¡Excelente! No hay productos con stock bajo
            </h3>
            <p className="text-slate-500">Todos tus productos están bien abastecidos.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Producto</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">SKU</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Categoría</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700">Segmento</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-700">Stock Actual</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-700">Mínimo</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-700">Faltante</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-700">Costo Unitario</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-700">Inversión</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-900">{product.name}</td>
                    <td className="px-6 py-4 text-slate-500 font-mono text-xs">{product.sku}</td>
                    <td className="px-6 py-4 text-slate-600">{product.categoryName}</td>
                    <td className="px-6 py-4 text-slate-600">{product.segmentName}</td>
                    <td className="px-6 py-4 text-right">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-50 text-red-700">
                        {product.stockQuantity} {product.unit}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right text-slate-700">
                      {product.minStock} {product.unit}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-bold bg-orange-50 text-orange-700">
                        {product.deficitQuantity} {product.unit}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right text-slate-700">
                      {formatMXN(product.costPrice)}
                    </td>
                    <td className="px-6 py-4 text-right font-semibold text-slate-900">
                      {formatMXN(product.costPrice * product.deficitQuantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
