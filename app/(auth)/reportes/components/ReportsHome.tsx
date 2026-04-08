"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from "recharts";
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  ShoppingBag, 
  AlertTriangle, 
  ArrowUpRight, 
  CreditCard,
  Calendar,
  Layers,
  Activity,
  ChevronDown,
  Download
} from "lucide-react";
import { formatMXN, cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

interface ReportData {
  summary: {
    todayTotal: number;
    todayCount: number;
    yesterdayTotal: number;
    diff: number;
    lowStockAlerts: number;
  };
  chartData: { name: string; total: number }[];
  segmentData: { name: string; value: number }[];
  topProducts: { name: string; quantity: number; revenue: number }[];
}

export function ReportsHome() {
  const router = useRouter();
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/reports/sales")
      .then(res => res.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-blue"></div>
      </div>
    );
  }

  const { summary, chartData, segmentData, topProducts } = data;
  const growth = summary.todayTotal > 0 ? (summary.diff / (summary.yesterdayTotal || 1)) * 100 : 0;

  return (
    <div className="space-y-8 animate-in fade-in transition-all duration-700">
      
      {/* Header with quick actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Panel de Control</h1>
          <p className="text-slate-500 mt-2 flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Ventas de hoy: <span className="text-emerald-600 font-bold">{formatMXN(summary.todayTotal)}</span>
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="rounded-xl border-slate-200 bg-white">
            <Download className="w-4 h-4 mr-2" />
            Exportar CSV
          </Button>
          <Button className="rounded-xl bg-brand-blue hover:bg-brand-700 text-white font-bold shadow-lg shadow-brand-100">
            Filtros Avanzados
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Total Today */}
        <Card className="border-none shadow-xl shadow-slate-100 bg-white group hover:scale-[1.02] transition-all duration-300 overflow-hidden relative">
          <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
             <DollarSign className="w-16 h-16 text-emerald-600" />
          </div>
          <CardHeader className="pb-2">
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Ingresos Hoy</p>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-slate-900 font-sora truncate">{formatMXN(summary.todayTotal)}</div>
            <div className="mt-2 flex items-center gap-1.5">
              {growth >= 0 ? (
                <div className="flex items-center text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  {growth.toFixed(1)}% vs ayer
                </div>
              ) : (
                <div className="flex items-center text-xs font-bold text-red-500 bg-red-50 px-2 py-0.5 rounded-full">
                  <TrendingDown className="w-3 h-3 mr-1" />
                  {Math.abs(growth).toFixed(1)}% vs ayer
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Sales count */}
        <Card className="border-none shadow-xl shadow-slate-100 bg-white group hover:scale-[1.02] transition-all duration-300">
          <CardHeader className="pb-2">
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Transacciones</p>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-slate-900 font-sora">{summary.todayCount}</div>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
              <ShoppingBag className="w-3 h-3" />
              ventas completadas
            </p>
          </CardContent>
        </Card>

        {/* Average Order */}
        <Card className="border-none shadow-xl shadow-slate-100 bg-white group hover:scale-[1.02] transition-all duration-300">
          <CardHeader className="pb-2">
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Ticket Promedio</p>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-slate-900 font-sora">
              {summary.todayCount > 0 ? formatMXN(summary.todayTotal / summary.todayCount) : "$0.00"}
            </div>
            <p className="text-xs text-slate-500 mt-1">Eficiencia de venta hoy</p>
          </CardContent>
        </Card>

        {/* Stock Alerts */}
        <Card 
          className="border-none shadow-xl shadow-slate-100 bg-white group hover:scale-[1.02] transition-all duration-300 relative cursor-pointer"
          onClick={() => router.push("/inventario/bajo-stock")}
        >
          <div className="absolute top-0 right-0 p-3">
             <div className={cn("w-3 h-3 rounded-full animate-pulse", summary.lowStockAlerts > 0 ? "bg-red-500" : "bg-emerald-500")} />
          </div>
          <CardHeader className="pb-2">
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Stock Crítico</p>
          </CardHeader>
          <CardContent>
            <div className={cn("text-3xl font-black font-sora", summary.lowStockAlerts > 0 ? "text-red-600" : "text-emerald-600")}>
              {summary.lowStockAlerts}
            </div>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
              <AlertTriangle className={cn("w-3 h-3", summary.lowStockAlerts > 0 ? "text-red-500" : "text-emerald-500")} />
              productos por reponer
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Main Sales Chart */}
        <Card className="border-none shadow-2xl shadow-slate-200/50 bg-white overflow-hidden">
          <CardHeader className="border-b border-slate-50 bg-slate-50/20">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-black text-slate-800 uppercase tracking-widest">Histórico Semanal</CardTitle>
                <p className="text-xs text-slate-400 font-medium">Ventas por día (MXN)</p>
              </div>
              <Activity className="w-5 h-5 text-emerald-500" />
            </div>
          </CardHeader>
          <CardContent className="pt-8 pl-0">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fill: '#94a3b8', fontSize: 11}}
                    dy={10} 
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fill: '#94a3b8', fontSize: 11}}
                    tickFormatter={(val) => `$${val}`}
                  />
                  <RechartsTooltip 
                    contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)'}}
                    formatter={(value) => formatMXN(Number(value))}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="total" 
                    stroke="#10b981" 
                    strokeWidth={4} 
                    fillOpacity={1} 
                    fill="url(#colorTotal)" 
                    animationDuration={1500}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Sales by Segment (Pie) */}
        <Card className="border-none shadow-2xl shadow-slate-200/50 bg-white">
          <CardHeader className="border-b border-slate-50 bg-slate-50/20">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-black text-slate-800 uppercase tracking-widest">Ventas por Segmento</CardTitle>
                <p className="text-xs text-slate-400 font-medium">Distribución de ingresos</p>
              </div>
              <Layers className="w-5 h-5 text-emerald-400" />
            </div>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={segmentData}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={100}
                  paddingAngle={8}
                  dataKey="value"
                  animationDuration={1500}
                >
                  {segmentData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="none" />
                  ))}
                </Pie>
                <RechartsTooltip 
                  contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)'}}
                  formatter={(value) => formatMXN(Number(value))}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-x-8 gap-y-2 mt-2">
              {segmentData.map((segment, index) => (
                <div key={segment.name} className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{backgroundColor: COLORS[index % COLORS.length]}}></div>
                  <span className="text-[10px] font-bold text-slate-600 truncate max-w-[100px]">{segment.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Products Table */}
      <Card className="border-none shadow-2xl shadow-slate-200/50 bg-white overflow-hidden">
        <CardHeader className="bg-brand-blue text-white py-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-black uppercase tracking-widest text-white">Productos Estrella</CardTitle>
              <p className="text-xs text-brand-100 font-medium">Top 5 más vendidos</p>
            </div>
            <TrendingUp className="w-5 h-5 text-brand-yellow" />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Producto</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Cant. Vendida</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Ingresos Totales</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Desempeño</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {topProducts.map((product, index) => (
                  <tr key={product.name} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold text-xs uppercase group-hover:bg-emerald-600 group-hover:text-white transition-all">
                          {index + 1}
                        </div>
                        <span className="font-bold text-slate-800 text-sm">{product.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-slate-600 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <span className="font-bold text-slate-900">{product.quantity}</span>
                        <span className="text-xs text-slate-400">uds</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="font-black text-slate-900 text-sm">{formatMXN(product.revenue)}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="w-32 h-1.5 bg-slate-100 rounded-full ml-auto overflow-hidden">
                        <div 
                          className="h-full bg-emerald-500 rounded-full animate-in slide-in-from-left duration-1000"
                          style={{ width: `${(product.revenue / topProducts[0].revenue) * 100}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      
      {/* Visual Footer */}
      <div className="flex items-center justify-center pt-4 opacity-30 select-none pointer-events-none">
        <Activity className="w-4 h-4 text-emerald-500 mr-2" />
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Analytics Engine Pulse</span>
      </div>
    </div>
  );
}
