"use client";

import { useState, useRef, useEffect } from "react";
import { 
  X, 
  CreditCard, 
  Banknote, 
  ChevronRight, 
  AlertCircle,
  Loader2,
  DollarSign
} from "lucide-react";
import { formatMXN, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

interface CheckoutModalProps {
  cartItems: any[];
  total: number;
  onClose: () => void;
  onSuccess: (data: { total: number; change: number | null }) => void;
}

export function CheckoutModal({ cartItems, total, onClose, onSuccess }: CheckoutModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<"EFECTIVO" | "TARJETA" | "TRANSFERENCIA">("EFECTIVO");
  const [receivedAmount, setReceivedAmount] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const receivedInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (paymentMethod === "EFECTIVO") {
      receivedInputRef.current?.focus();
    }
  }, [paymentMethod]);

  const received = parseFloat(receivedAmount) || 0;
  const change = received > 0 ? (received - total) : null;
  const isInsufficient = paymentMethod === "EFECTIVO" && receivedAmount !== "" && received < total;

  const handleCheckout = async () => {
    if (isInsufficient) {
      toast.error("El monto recibido es insuficiente");
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const response = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cartItems,
          totalAmount: total,
          paymentMethod: paymentMethod.toLowerCase(),
          moneyReceived: paymentMethod === "EFECTIVO" ? received : null,
          change: paymentMethod === "EFECTIVO" && change !== null ? change : null,
          notes: "",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Error al procesar la venta");
      }

      toast.success("Venta procesada con éxito");
      onSuccess({ total, change });
    } catch (err: any) {
      console.error(err);
      setError(err.message);
      toast.error(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-all animate-in fade-in duration-200">
      <div className="bg-white rounded-4xl shadow-2xl w-full max-w-xl overflow-hidden flex flex-col md:flex-row max-h-[90vh] border border-slate-200 md:h-[500px]">
        
        {/* Lado Izquierdo: Resumen */}
        <div className="flex-1 p-8 bg-slate-50 border-r border-slate-100 flex flex-col h-full overflow-hidden">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-900 font-sora">Resumen</h3>
            <span className="text-xs font-bold bg-slate-200 px-2 py-0.5 rounded-full text-slate-500">
              {cartItems.length} {cartItems.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 pr-1 scrollbar-thin">
            {cartItems.map((item, idx) => (
              <div key={idx} className="flex justify-between text-sm group">
                <div className="flex-1 min-w-0 pr-4">
                  <div className="font-medium text-slate-700 truncate">{item.name}</div>
                  <div className="text-[10px] text-slate-400">x{item.quantity} - {formatMXN(item.price)}</div>
                </div>
                <div className="font-bold text-slate-900">{formatMXN(item.price * item.quantity)}</div>
              </div>
            ))}
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200">
            <div className="flex justify-between items-end">
              <span className="text-sm font-medium text-slate-500">Total a pagar</span>
              <span className="text-3xl font-black text-slate-900 font-sora tracking-tighter">
                {formatMXN(total)}
              </span>
            </div>
          </div>
        </div>

        {/* Lado Derecho: Pago */}
        <div className="flex-1 p-8 flex flex-col h-full bg-white">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-slate-900 font-sora">Método de Pago</h3>
            <button 
              onClick={onClose}
              className="p-1 rounded-full hover:bg-slate-100 text-slate-400 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Selector de Método */}
          <div className="grid grid-cols-2 gap-3 mb-8">
            <button
              onClick={() => setPaymentMethod("EFECTIVO")}
              className={cn(
                "p-4 rounded-2xl flex flex-col items-center gap-2 border-2 transition-all",
                paymentMethod === "EFECTIVO" 
                  ? "bg-emerald-50 border-emerald-500 text-emerald-700 shadow-sm" 
                  : "bg-white border-slate-100 text-slate-500 hover:border-slate-200"
              )}
            >
              <Banknote className="w-6 h-6" />
              <span className="text-xs font-bold">Efectivo</span>
            </button>
            <button
              onClick={() => setPaymentMethod("TARJETA")}
              className={cn(
                "p-4 rounded-2xl flex flex-col items-center gap-2 border-2 transition-all",
                paymentMethod === "TARJETA" 
                  ? "bg-blue-50 border-blue-500 text-blue-700 shadow-sm" 
                  : "bg-white border-slate-100 text-slate-500 hover:border-slate-200"
              )}
            >
              <CreditCard className="w-6 h-6" />
              <span className="text-xs font-bold">Tarjeta</span>
            </button>
          </div>

          <div className="flex-1">
            {paymentMethod === "EFECTIVO" && (
              <div className="space-y-4 animate-in slide-in-from-bottom-2 duration-300">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5 pl-1">
                    <DollarSign className="w-3 h-3" />
                    Pago Recibido
                  </label>
                  <Input
                    ref={receivedInputRef}
                    type="number"
                    placeholder="0.00"
                    value={receivedAmount}
                    onChange={(e) => setReceivedAmount(e.target.value)}
                    className={cn(
                      "text-2xl font-black py-7 text-center rounded-2xl border-2 transition-all",
                      isInsufficient 
                        ? "border-red-300 bg-red-50 text-red-900 focus:ring-red-200" 
                        : "border-slate-200 bg-white focus:ring-emerald-200 focus:border-emerald-500"
                    )}
                  />
                </div>

                <div className={cn(
                  "p-5 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all",
                  isInsufficient 
                    ? "bg-red-50 border-red-100" 
                    : change !== null && change > 0 
                      ? "bg-emerald-50 border-emerald-100" 
                      : "bg-slate-50 border-slate-100"
                )}>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {isInsufficient ? "Faltante" : change === 0 ? "Exacto" : "Cambio / Vuelto"}
                  </span>
                  <div className={cn(
                    "text-2xl font-black font-sora",
                    isInsufficient ? "text-red-600" : "text-emerald-700"
                  )}>
                    {change !== null ? formatMXN(Math.abs(change)) : "—"}
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === "TARJETA" && (
              <div className="h-full flex flex-col items-center justify-center space-y-4 text-center text-blue-900 animate-in fade-in duration-500">
                <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center">
                  <CreditCard className="w-8 h-8 text-blue-600" />
                </div>
                <div className="space-y-1">
                  <p className="font-bold">Pago con Terminal</p>
                  <p className="text-xs opacity-60">Procesa el pago en tu terminal física antes de confirmar</p>
                </div>
              </div>
            )}
          </div>

          <Button
            onClick={handleCheckout}
            disabled={isProcessing || isInsufficient || (paymentMethod === "EFECTIVO" && !receivedAmount)}
            className={cn(
              "w-full py-7 rounded-2xl font-black text-lg transition-all shadow-lg active:scale-[0.98] mt-4",
              isProcessing ? "opacity-70 bg-slate-900" : "bg-emerald-600 hover:bg-emerald-700"
            )}
          >
            {isProcessing ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <>
                Confirmar Venta
                <ChevronRight className="w-6 h-6 ml-1" />
              </>
            )}
          </Button>

          {error && (
            <div className="mt-3 flex items-center gap-2 text-[11px] text-red-500 bg-red-50 p-2 rounded-lg border border-red-100 animate-in fade-in">
              <AlertCircle className="w-3 h-3 shrink-0" />
              <p className="font-medium line-clamp-1">{error}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
