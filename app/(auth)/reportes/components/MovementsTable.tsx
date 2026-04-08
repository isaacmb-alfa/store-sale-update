"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { 
  ArrowUpRight, 
  ArrowDownLeft, 
  RefreshCw, 
  Calendar, 
  User, 
  Package, 
  FileText 
} from "lucide-react";
import { cn } from "@/lib/utils";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";

interface Movement {
  id: string;
  type: "IN" | "OUT" | "ADJUSTMENT";
  quantity: number;
  reason: string | null;
  createdAt: string;
  product: {
    name: string;
    sku: string | null;
  };
  user: {
    name: string;
    email: string;
  };
}

const TYPE_CONFIG = {
  IN: { 
    label: "Entrada", 
    icon: ArrowDownLeft, 
    className: "bg-emerald-100 text-emerald-700 border-emerald-200" 
  },
  OUT: { 
    label: "Salida", 
    icon: ArrowUpRight, 
    className: "bg-red-100 text-red-700 border-red-200" 
  },
  ADJUSTMENT: { 
    label: "Ajuste", 
    icon: RefreshCw, 
    className: "bg-amber-100 text-amber-700 border-amber-200" 
  }
};

export function MovementsTable() {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/reports/details/movements")
      .then((res) => res.json())
      .then((data) => setMovements(data.movements || []))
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
            <TableHead className="w-[180px] font-bold text-slate-400 text-[10px] uppercase tracking-widest">
              <div className="flex items-center gap-2">
                <Calendar className="w-3 h-3 text-brand-blue" /> Fecha
              </div>
            </TableHead>
            <TableHead className="font-bold text-slate-400 text-[10px] uppercase tracking-widest">
              <div className="flex items-center gap-2">
                <Package className="w-3 h-3 text-brand-blue" /> Producto
              </div>
            </TableHead>
            <TableHead className="text-center font-bold text-slate-400 text-[10px] uppercase tracking-widest">
              Movimiento
            </TableHead>
            <TableHead className="text-center font-bold text-slate-400 text-[10px] uppercase tracking-widest">
              Cantidad
            </TableHead>
            <TableHead className="font-bold text-slate-400 text-[10px] uppercase tracking-widest">
               Responsable
            </TableHead>
            <TableHead className="font-bold text-slate-400 text-[10px] uppercase tracking-widest">
               Motivo
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {movements.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="h-32 text-center text-slate-400">
                No hay movimientos de inventario registrados
              </TableCell>
            </TableRow>
          ) : (
            movements.map((mov) => {
              const Config = TYPE_CONFIG[mov.type];
              return (
                <TableRow key={mov.id} className="hover:bg-slate-50/50 transition-colors group">
                  <TableCell className="font-medium text-slate-600 text-sm">
                    {format(new Date(mov.createdAt), "dd MMM, HH:mm", { locale: es })}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-slate-900 leading-tight">
                        {mov.product.name}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {mov.product.sku || "N/A"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className={cn(
                      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black border",
                      Config.className
                    )}>
                      <Config.icon className="w-3 h-3" />
                      {Config.label.toUpperCase()}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className={cn(
                      "font-black text-sm",
                      mov.type === "IN" ? "text-emerald-600" : mov.type === "OUT" ? "text-red-600" : "text-amber-600"
                    )}>
                      {mov.type === "IN" ? "+" : mov.type === "OUT" ? "-" : ""}{mov.quantity}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-slate-700 leading-tight">
                        {mov.user.name || "Usuario"}
                      </span>
                      <span className="text-[10px] text-slate-400 leading-tight">
                        {mov.user.email}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 max-w-[200px]">
                      <FileText className="w-3 h-3 text-slate-300 shrink-0" />
                      <span className="text-xs text-slate-500 italic truncate">
                        {mov.reason || "Sin especificar"}
                      </span>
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
