"use client";
import { useState } from "react";
import { SaleItem, Sale } from "@/lib/types";
import { formatMXN, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Minus, Plus, Trash2, CreditCard, Banknote, ArrowLeftRight } from "lucide-react";

interface Props {
  items: SaleItem[];
  onUpdateQty: (productId: string, qty: number) => void;
  onCheckout: (method: Sale["paymentMethod"], notes?: string) => void;
  onClear: () => void;
}

const PAYMENT_METHODS: { value: Sale["paymentMethod"]; label: string; icon: typeof Banknote }[] = [
  { value: "efectivo",      label: "Efectivo",     icon: Banknote },
  { value: "tarjeta",       label: "Tarjeta",      icon: CreditCard },
  { value: "transferencia", label: "Transferencia", icon: ArrowLeftRight },
];

export function CartPanel({ items, onUpdateQty, onCheckout, onClear }: Props) {
  const [selectedMethod, setSelectedMethod] = useState<Sale["paymentMethod"]>("efectivo");

  const total = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const totalCost = items.reduce((sum, i) => sum + i.costPrice * i.quantity, 0);
  const totalMargin = total > 0 ? ((total - totalCost) / total) * 100 : 0;

  function handleCheckout() {
    if (items.length === 0) return;
    onCheckout(selectedMethod);
  }

  return (
    <div className="w-72 shrink-0 bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden">
      <div className="p-4 border-b border-slate-100 flex items-center justify-between">
        <h3 className="font-sora text-sm font-semibold text-slate-800">Carrito</h3>
        {items.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="text-xs text-slate-400 hover:text-red-500 transition-colors flex items-center gap-1 focus-visible:ring-2 focus-visible:ring-red-500"
            aria-label="Limpiar carrito"
          >
            <Trash2 size={12} aria-hidden="true" /> Limpiar
          </button>
        )}
      </div>

      {/* Items */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {items.length === 0 ? (
          <p className="text-center text-sm text-slate-400 py-8">
            Agrega productos para iniciar una venta
          </p>
        ) : (
          items.map(item => (
            <div key={item.productId} className="bg-slate-50 rounded-lg p-3 space-y-2">
              <p className="text-xs font-semibold text-slate-800 leading-tight">{item.productName}</p>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onUpdateQty(item.productId, item.quantity - 1)}
                    className="w-6 h-6 rounded-md bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-brand-500"
                    aria-label={`Disminuir cantidad de ${item.productName}`}
                  >
                    <Minus size={11} aria-hidden="true" />
                  </button>
                  <span className="w-7 text-center text-sm font-semibold">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => onUpdateQty(item.productId, item.quantity + 1)}
                    className="w-6 h-6 rounded-md bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-brand-500"
                    aria-label={`Aumentar cantidad de ${item.productName}`}
                  >
                    <Plus size={11} aria-hidden="true" />
                  </button>
                </div>
                <span className="text-sm font-semibold text-slate-800">
                  {formatMXN(item.unitPrice * item.quantity)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Summary */}
      {items.length > 0 && (
        <div className="p-4 border-t border-slate-100 space-y-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-slate-500">
              <span>Subtotal</span>
              <span>{formatMXN(total)}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-500">
              <span>Margen promedio</span>
              <span className="text-emerald-600 font-medium">{totalMargin.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 border-t border-slate-100">
              <span>Total</span>
              <span className="font-sora text-lg">{formatMXN(total)}</span>
            </div>
          </div>

          {/* Payment method */}
          <div className="grid grid-cols-3 gap-1.5">
            {PAYMENT_METHODS.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setSelectedMethod(value)}
                className={cn(
                  "flex flex-col items-center gap-1 py-2 rounded-lg border text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand-blue",
                  selectedMethod === value
                    ? "border-brand-blue bg-brand-blue/10 text-brand-blue"
                    : "border-slate-200 text-slate-500 hover:bg-slate-50"
                )}
                aria-label={`Seleccionar ${label} como método de pago`}
                aria-pressed={selectedMethod === value}
              >
                <Icon size={14} aria-hidden="true" />
                <span className="leading-tight text-center">{label}</span>
              </button>
            ))}
          </div>

          <Button
            className="w-full bg-brand-blue hover:bg-brand-blue/90 text-white"
            onClick={handleCheckout}
          >
            Cobrar {formatMXN(total)}
          </Button>
        </div>
      )}
    </div>
  );
}
