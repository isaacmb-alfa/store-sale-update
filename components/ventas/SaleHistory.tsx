"use client";
import { Sale } from "@/lib/types";
import { formatMXN, cn } from "@/lib/utils";
import { CreditCard, Banknote, ArrowLeftRight } from "lucide-react";

interface Props {
  sales: Sale[];
  todayTotal: number;
}

const methodConfig = {
  efectivo:      { label: "Efectivo",      icon: Banknote,         color: "text-emerald-600" },
  tarjeta:       { label: "Tarjeta",       icon: CreditCard,       color: "text-blue-600" },
  transferencia: { label: "Transferencia", icon: ArrowLeftRight,   color: "text-slate-600" },
};

export function SaleHistory({ sales, todayTotal }: Props) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between bg-white rounded-xl border border-slate-200 p-4">
        <div>
          <p className="text-xs text-slate-500 font-medium">Total del día</p>
          <p className="font-sora text-2xl font-bold text-slate-900">{formatMXN(todayTotal)}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500 font-medium">Transacciones</p>
          <p className="font-sora text-2xl font-bold text-slate-900">{sales.length}</p>
        </div>
      </div>

      {sales.length === 0 ? (
        <div className="text-center py-12 text-sm text-slate-400">
          Sin ventas registradas hoy
        </div>
      ) : (
        <div className="space-y-3">
          {sales.map(sale => {
            const m = methodConfig[sale.paymentMethod];
            const Icon = m.icon;
            return (
              <div key={sale.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon size={14} className={m.color} />
                    <span className={cn("text-xs font-semibold", m.color)}>{m.label}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-sora font-bold text-slate-900">{formatMXN(sale.total)}</p>
                    <p className="text-xs text-slate-400">
                      {new Date(sale.createdAt).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
                <div className="space-y-1">
                  {sale.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-xs text-slate-500">
                      <span>{item.productName} × {item.quantity}</span>
                      <span>{formatMXN(item.unitPrice * item.quantity)}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
