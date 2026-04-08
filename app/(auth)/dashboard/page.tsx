"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { KPICard } from "@/components/dashboard/KPICard";
import { SalesChart } from "@/components/dashboard/SalesChart";
import { TopProductsChart } from "@/components/dashboard/TopProductsChart";
import { formatMXN } from "@/lib/utils";
import { TrendingUp, Package, AlertTriangle, ShoppingBag, Loader2 } from "lucide-react";

interface DashboardData {
  summary: {
    todayTotal: number;
    todayCount: number;
    yesterdayTotal: number;
    diff: number;
    lowStockAlerts: number;
    totalProducts: number;
  };
  chartData: { name: string; total: number }[];
  topProducts: { name: string; quantity: number; revenue: number }[];
}

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const response = await fetch("/api/reports/sales");
        const json = await response.json();
        setData(json);
      } catch (error) {
        console.error("Error loading dashboard data:", error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchDashboard();
  }, []);

  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="w-8 h-8 animate-spin text-brand-blue" />
          <p className="text-slate-500 font-medium">Cargando tablero...</p>
        </div>
      </div>
    );
  }

  const { summary, chartData, topProducts } = data;
  const growth = summary.todayTotal > 0 ? (summary.diff / (summary.yesterdayTotal || 1)) * 100 : 0;
  
  // Transform and limit chart data for the small preview
  const weekRevenue = chartData.reduce((acc, curr) => acc + curr.total, 0);
  const chartMapped = chartData.map(d => ({ day: d.name, total: d.total }));

  return (
    <div className="p-6 pt-8 space-y-6 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-2">Visión general del desempeño del negocio</p>
        </div>
        <div className="text-xs bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
          Actualizado hace un momento
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <KPICard
          title="Ventas Hoy"
          value={formatMXN(summary.todayTotal)}
          change={growth > 0 ? `+${growth.toFixed(1)}% vs ayer` : `${growth.toFixed(1)}% vs ayer`}
          trend={growth > 0 ? "up" : growth < 0 ? "down" : "neutral"}
          icon={ShoppingBag}
          color="brand"
        />
        <KPICard
          title="Ingresos Semanales"
          value={formatMXN(weekRevenue)}
          change="Últimos 7 días"
          trend="up"
          icon={TrendingUp}
          color="blue"
        />
        <KPICard
          title="Productos Activos"
          value={summary.totalProducts.toString()}
          change="Catalogo disponible"
          trend="neutral"
          icon={Package}
          color="slate"
        />
        <KPICard
          title="Alertas de Stock"
          value={summary.lowStockAlerts.toString()}
          change={summary.lowStockAlerts > 0 ? "Requiere atención" : "Bien abastecido"}
          trend={summary.lowStockAlerts > 0 ? "down" : "up"}
          icon={AlertTriangle}
          color={summary.lowStockAlerts > 0 ? "red" : "brand"}
          onClick={() => router.push("/inventario/bajo-stock")}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2">
          <SalesChart data={chartMapped} />
        </div>
        <div>
          <TopProductsChart data={topProducts} />
        </div>
      </div>
    </div>
  );
}
