"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, Loader2, Receipt, Copy, Check } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { formatMXN, cn } from "@/lib/utils";
import { toast } from "sonner";

interface SaleItem {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  subtotal: number;
  margin: number;
  marginPercent: number;
}

interface SaleSummary {
  itemsCount: number;
  totalItems: number;
  totalCost: number;
  totalMargin: number;
  totalMarginPercent: number;
}

interface SaleDetail {
  id: string;
  totalAmount: number;
  paymentMethod: string;
  moneyReceived: number | null;
  change: number | null;
  notes: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  items: SaleItem[];
  summary: SaleSummary;
}

export default function VentaDetallePage() {
  const router = useRouter();
  const params = useParams();
  const saleId = params.id as string;

  const [sale, setSale] = useState<SaleDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function fetchSaleDetails() {
      try {
        const response = await fetch(`/api/sales/${saleId}/details`);
        if (!response.ok) throw new Error("Failed to fetch sale details");
        const json = await response.json();
        setSale(json.sale);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error desconocido");
      } finally {
        setIsLoading(false);
      }
    }
    fetchSaleDetails();
  }, [saleId]);

  const handleCopyReceipt = async () => {
    if (!sale) return;

    const receipt = `
╔════════════════════════════════════╗
║       ICAA STORE MANAGER          ║
╚════════════════════════════════════╝

COMPROBANTE DE VENTA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Folio: ${sale.id}
Fecha: ${format(new Date(sale.createdAt), "dd/MM/yyyy HH:mm:ss")}
Vendedor: ${sale.user.name}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
DETALLES DE LA VENTA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${sale.items
  .map(
    (item) => `
${item.productName} #${item.productSku}
  Cantidad: ${item.quantity} x ${formatMXN(item.unitPrice)}
  Subtotal: ${formatMXN(item.subtotal)}
`
  )
  .join("\n")}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
RESUMEN
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Productos: ${sale.summary.itemsCount}
Unidades: ${sale.summary.totalItems}
Costo: ${formatMXN(sale.summary.totalCost)}
Ganancia: ${formatMXN(sale.summary.totalMargin)} (${sale.summary.totalMarginPercent.toFixed(1)}%)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TOTAL: ${formatMXN(sale.totalAmount)}
Pago: ${sale.paymentMethod.toUpperCase()}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Notas: ${sale.notes || "Sin notas"}

╔════════════════════════════════════╗
║     ¡GRACIAS POR SU COMPRA!        ║
╚════════════════════════════════════╝
`;

    try {
      await navigator.clipboard.writeText(receipt.trim());
      setCopied(true);
      toast.success("Recibo copiado al portapapeles", {
        icon: <Check className="text-emerald-500" />,
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error("No se pudo copiar el recibo");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="w-8 h-8 animate-spin text-brand-blue" />
          <p className="text-slate-500 font-medium">Cargando detalle de venta...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 pt-8 max-w-2xl mx-auto">
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.back()}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Atrás
        </Button>
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-red-700 text-center">
          <p className="font-semibold text-lg">Error al cargar la venta</p>
          <p className="text-sm mt-2">{error}</p>
        </div>
      </div>
    );
  }

  if (!sale) {
    return (
      <div className="p-6 pt-8 max-w-2xl mx-auto">
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.back()}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Atrás
        </Button>
        <p className="text-center text-slate-500">Venta no encontrada</p>
      </div>
    );
  }

  return (
    <div className="p-6 pt-8 max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.back()}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Atrás
        </Button>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Receipt className="w-6 h-6" />
          Detalle de Venta
        </h1>
        <div className="w-[87px]" /> {/* Espaciador para centrar título */}
      </div>

      {/* Ticket de Venta */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {/* Header del Ticket */}
        <div className="bg-gradient-to-r from-brand-blue to-brand-700 text-white p-8 text-center space-y-2">
          <h2 className="text-2xl font-bold">ICAA STORE</h2>
          <p className="text-sm opacity-90">Comprobante de Venta</p>
          <p className="text-xs opacity-70 font-mono">{sale.id}</p>
        </div>

        {/* Información de la Venta */}
        <div className="p-6 space-y-4 border-b border-slate-200">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-slate-500 font-semibold uppercase">Fecha</p>
              <p className="text-sm font-medium mt-1">
                {format(new Date(sale.createdAt), "dd MMMM yyyy", { locale: es })}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {format(new Date(sale.createdAt), "HH:mm:ss")}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 font-semibold uppercase">Vendedor</p>
              <p className="text-sm font-medium mt-1">{sale.user.name}</p>
              <p className="text-xs text-slate-500 mt-1">{sale.user.email}</p>
            </div>
          </div>

          <div>
            <p className="text-xs text-slate-500 font-semibold uppercase">Método de Pago</p>
            <p className="text-sm font-medium mt-1 capitalize bg-blue-50 text-blue-700 px-3 py-1 rounded inline-block">
              {sale.paymentMethod === "efectivo"
                ? "💵 Efectivo"
                : sale.paymentMethod === "tarjeta"
                ? "💳 Tarjeta"
                : sale.paymentMethod}
            </p>
            {sale.paymentMethod === "efectivo" && sale.moneyReceived && (
              <div className="mt-2 flex gap-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">Recibido</p>
                  <p className="text-slate-900 font-medium">{formatMXN(sale.moneyReceived)}</p>
                </div>
                {sale.change !== null && sale.change > 0 && (
                  <div>
                    <p className="text-xs text-slate-500 font-semibold uppercase">Cambio</p>
                    <p className="text-emerald-600 font-medium">{formatMXN(sale.change)}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {sale.notes && (
            <div>
              <p className="text-xs text-slate-500 font-semibold uppercase">Notas</p>
              <p className="text-sm mt-1 text-slate-700 italic">{sale.notes}</p>
            </div>
          )}
        </div>

        {/* Tabla de Productos */}
        <div className="p-6 border-b border-slate-200">
          <div className="space-y-3 mb-4">
            <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-slate-500 uppercase pb-2 border-b">
              <div className="col-span-5">Producto</div>
              <div className="col-span-2 text-right">Cantidad</div>
              <div className="col-span-2 text-right">Precio</div>
              <div className="col-span-3 text-right">Subtotal</div>
            </div>

            {sale.items.map((item) => (
              <div key={item.id} className="space-y-2">
                <div className="grid grid-cols-12 gap-2 text-sm">
                  <div className="col-span-5">
                    <p className="font-medium text-slate-900">{item.productName}</p>
                    <p className="text-xs text-slate-500 font-mono">{item.productSku}</p>
                  </div>
                  <div className="col-span-2 text-right text-slate-700">
                    {item.quantity}
                  </div>
                  <div className="col-span-2 text-right text-slate-700">
                    {formatMXN(item.unitPrice)}
                  </div>
                  <div className="col-span-3 text-right font-semibold text-slate-900">
                    {formatMXN(item.subtotal)}
                  </div>
                </div>

                {/* Fila de Margen */}
                <div className="grid grid-cols-12 gap-2 text-xs text-slate-500 px-2 py-1 bg-emerald-50 rounded">
                  <div className="col-span-5 text-emerald-700 font-medium">Ganancia:</div>
                  <div className="col-span-7" />
                  <div className="col-span-3 text-right text-emerald-700 font-medium">
                    {formatMXN(item.margin)} ({item.marginPercent.toFixed(1)}%)
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Resumen */}
        <div className="p-6 bg-slate-50 border-b border-slate-200 space-y-3">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="text-slate-600">
              <p>Productos:</p>
              <p>Unidades:</p>
              <p>Costo Total:</p>
            </div>
            <div className="text-right font-medium text-slate-900">
              <p>{sale.summary.itemsCount}</p>
              <p>{sale.summary.totalItems}</p>
              <p>{formatMXN(sale.summary.totalCost)}</p>
            </div>
          </div>

          <div className="pt-3 border-t">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-sm text-slate-600">Ganancia Total:</div>
              <div className={cn(
                "text-right text-sm font-semibold px-3 py-1 rounded",
                "bg-emerald-50 text-emerald-700"
              )}>
                {formatMXN(sale.summary.totalMargin)} ({sale.summary.totalMarginPercent.toFixed(1)}%)
              </div>
            </div>
          </div>
        </div>

        {/* Total */}
        <div className="p-6 bg-gradient-to-r from-brand-50 to-blue-50 border-b border-slate-200">
          <div className="text-center space-y-2">
            <p className="text-xs text-slate-500 uppercase font-semibold">Total a Pagar</p>
            <p className="text-4xl font-black text-brand-blue">
              {formatMXN(sale.totalAmount)}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 bg-white text-center space-y-2">
          <p className="text-sm text-slate-600">¡Gracias por su compra!</p>
          <p className="text-xs text-slate-400">ICAA Store Manager - {new Date().getFullYear()}</p>
        </div>
      </div>

      {/* Botones de Acción */}
      <div className="flex gap-3 justify-center">
        <Button
          onClick={handleCopyReceipt}
          className="gap-2"
        >
          <Copy className={cn("w-4 h-4", copied && "hidden")} />
          <Check className={cn("w-4 h-4", !copied && "hidden")} />
          {copied ? "Copiado" : "Copiar Recibo"}
        </Button>
      </div>
    </div>
  );
}
