"use client";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { WEEKLY_SALES } from "@/lib/mock-data";
import { formatMXN } from "@/lib/utils";

export function SalesReport() {
  const totalRevenue = WEEKLY_SALES.reduce((s, d) => s + d.total, 0);
  const totalTransactions = WEEKLY_SALES.reduce((s, d) => s + d.transactions, 0);
  const avgTicket = totalRevenue / totalTransactions;
  const bestDay = [...WEEKLY_SALES].sort((a, b) => b.total - a.total)[0];

  return (
    <div className="space-y-4">
      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Ingresos semana", value: formatMXN(totalRevenue) },
          { label: "Transacciones",   value: totalTransactions.toString() },
          { label: "Ticket promedio", value: formatMXN(avgTicket) },
          { label: "Mejor día",       value: bestDay.day },
        ].map(item => (
          <div key={item.label} className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500 font-medium">{item.label}</p>
            <p className="font-sora text-xl font-bold text-slate-900 mt-1">{item.value}</p>
          </div>
        ))}
      </div>

      {/* Bar chart */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-sora text-sm font-semibold text-slate-700 mb-4">
          Ventas e Ingresos — Últimos 7 días
        </h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={WEEKLY_SALES} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis
              dataKey="day"
              tick={{ fontSize: 11, fill: "#94a3b8" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 11, fill: "#94a3b8" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `$${v}`}
              width={52}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fontSize: 11, fill: "#94a3b8" }}
              axisLine={false}
              tickLine={false}
              width={36}
            />
            <Tooltip
              contentStyle={{ border: "1px solid #e2e8f0", borderRadius: 8, fontSize: 12 }}
              formatter={(value: number, name: string) =>
                name === "total"
                  ? [formatMXN(value), "Ingresos"]
                  : [value, "Transacciones"]
              }
            />
            <Legend
              formatter={(value) => value === "total" ? "Ingresos" : "Transacciones"}
              wrapperStyle={{ fontSize: 12 }}
            />
            <Bar yAxisId="left" dataKey="total" fill="#F97316" radius={[4, 4, 0, 0]} />
            <Bar yAxisId="right" dataKey="transactions" fill="#94a3b8" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
