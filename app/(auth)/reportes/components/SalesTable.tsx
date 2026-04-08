"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { 
  Calendar, 
  CreditCard, 
  Hash, 
  User, 
  ShoppingBag, 
  Filter,
  X,
  Trash2,
  Loader,
  Eye,
  ArrowRight
} from "lucide-react";
import { formatMXN } from "@/lib/utils";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Sale {
  id: string;
  totalAmount: number;
  paymentMethod: string;
  createdAt: string;
  user: {
    name: string;
    email: string;
  };
  items: Array<{
    id: string;
    productId: string;
    product: {
      id: string;
      name: string;
    };
  }>;
  _count: {
    items: number;
  };
}

interface SalesTableProps {
  onDataChange?: (data: any) => void;
}

export function SalesTable({ onDataChange }: SalesTableProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  
  // Filtros
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [productName, setProductName] = useState("");
  const [filterApplied, setFilterApplied] = useState(false);

  // Estados para productos únicos
  const [products, setProducts] = useState<Array<{ id: string; name: string }>>([])
  // Estados para diálogo de confirmación de eliminación
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [saleToDelete, setSaleToDelete] = useState<string | null>(null);

  const fetchSales = async (from?: string, to?: string, prodId?: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (from) params.append("dateFrom", from);
      if (to) params.append("dateTo", to);
      if (prodId) params.append("productId", prodId);

      const response = await fetch(`/api/reports/details/sales?${params.toString()}`);
      const data = await response.json();
      setSales(data.sales || []);
      
      // Extraer productos únicos
      const uniqueProducts = Array.from(
        new Map(
          (data.sales || []).flatMap((s: Sale) => 
            s.items.map(i => [i.productId, { id: i.productId, name: i.product.name }])
          )
        ).values()
      ) as any[];
      setProducts(uniqueProducts);

      onDataChange?.({
        sales: data.sales || [],
        filter: {
          dateFrom: from,
          dateTo: to,
          productId: prodId,
        }
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (saleId: string) => {
    setSaleToDelete(saleId);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!saleToDelete) return;

    setDeleting(saleToDelete);
    try {
      const response = await fetch(`/api/sales/${saleToDelete}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const error = await response.json();
        alert(`Error: ${error.error || "No se pudo eliminar la venta"}`);
        return;
      }

      // Actualizar tabla
      setSales(sales.filter(s => s.id !== saleToDelete));
      onDataChange?.({
        sales: sales.filter(s => s.id !== saleToDelete),
        filter: {
          dateFrom,
          dateTo,
          productId: undefined,
        }
      });
    } catch (error) {
      console.error("Error deleting sale:", error);
      alert("Error al eliminar la venta");
    } finally {
      setDeleting(null);
      setDeleteConfirmOpen(false);
      setSaleToDelete(null);
    }
  };

  useEffect(() => {
    fetchSales();
  }, []);

  const handleApplyFilter = () => {
    const prodId = products.find(p => p.name.toLowerCase() === productName.toLowerCase())?.id;
    fetchSales(dateFrom, dateTo, prodId);
    setFilterApplied(true);
  };

  const handleClearFilter = () => {
    setDateFrom("");
    setDateTo("");
    setProductName("");
    setFilterApplied(false);
    fetchSales();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-blue"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filtros */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-3">
            <Filter className="w-4 h-4 text-brand-blue" />
            <span className="font-bold text-slate-600 text-sm uppercase">Filtros</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase block mb-1.5">
                Desde
              </label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="rounded-lg border-slate-200"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-400 uppercase block mb-1.5">
                Hasta
              </label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="rounded-lg border-slate-200"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-400 uppercase block mb-1.5">
                Producto
              </label>
              <Input
                type="text"
                placeholder="Nombre del producto..."
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="rounded-lg border-slate-200"
                list="products-list"
              />
              <datalist id="products-list">
                {products.map((prod) => (
                  <option key={prod.id} value={prod.name} />
                ))}
              </datalist>
            </div>

            <div className="flex gap-2 items-end">
              <Button
                onClick={handleApplyFilter}
                className="rounded-lg bg-brand-blue text-white font-bold text-xs uppercase flex-1 h-10"
              >
                Aplicar
              </Button>
              {filterApplied && (
                <Button
                  onClick={handleClearFilter}
                  variant="outline"
                  className="rounded-lg h-10 px-3"
                >
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>

          {filterApplied && (
            <div className="text-xs text-brand-blue font-semibold bg-blue-50 px-3 py-2 rounded-lg">
              ✓ Filtro aplicado
              {dateFrom && ` • Desde: ${format(new Date(dateFrom), "dd MMM yyyy")}`}
              {dateTo && ` • Hasta: ${format(new Date(dateTo), "dd MMM yyyy")}`}
              {productName && ` • Producto: ${productName}`}
            </div>
          )}
        </div>
      </div>

      {/* Tabla */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <Table>
          <TableHeader className="bg-slate-50/50">
            <TableRow>
              <TableHead className="w-45 font-bold text-slate-400 text-[10px] uppercase tracking-widest">
                <div className="flex items-center gap-2">
                  <Calendar className="w-3 h-3 text-brand-blue" /> Fecha
                </div>
              </TableHead>
              <TableHead className="font-bold text-slate-400 text-[10px] uppercase tracking-widest">
                <div className="flex items-center gap-2">
                  <Hash className="w-3 h-3 text-brand-blue" /> Folio
                </div>
              </TableHead>
              <TableHead className="font-bold text-slate-400 text-[10px] uppercase tracking-widest">
                <div className="flex items-center gap-2">
                  <User className="w-3 h-3 text-brand-blue" /> Vendedor
                </div>
              </TableHead>
              <TableHead className="text-center font-bold text-slate-400 text-[10px] uppercase tracking-widest">
                <div className="flex items-center justify-center gap-2">
                  <ShoppingBag className="w-3 h-3 text-brand-blue" /> Artículos
                </div>
              </TableHead>
              <TableHead className="font-bold text-slate-400 text-[10px] uppercase tracking-widest">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-3 h-3 text-brand-blue" /> Pago
                </div>
              </TableHead>
              <TableHead className="text-right font-bold text-slate-400 text-[10px] uppercase tracking-widest">
                Total
              </TableHead>
              <TableHead className="w-15 text-center font-bold text-slate-400 text-[10px] uppercase tracking-widest">
                Ver
              </TableHead>
              {session?.user?.role === "SUPER_ADMIN" && (
                <TableHead className="w-15 text-center font-bold text-slate-400 text-[10px] uppercase tracking-widest">
                  Acciones
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {sales.length === 0 ? (
              <TableRow>
                <TableCell colSpan={session?.user?.role === "SUPER_ADMIN" ? 8 : 7} className="h-32 text-center text-slate-400">
                  No se encontraron ventas
                </TableCell>
              </TableRow>
            ) : (
              sales.map((sale) => (
                <TableRow key={sale.id} className="hover:bg-slate-50/50 transition-colors group">
                  <TableCell className="font-medium text-slate-600 text-sm">
                    {format(new Date(sale.createdAt), "dd MMM, HH:mm", { locale: es })}
                  </TableCell>
                  <TableCell>
                    <code className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 font-mono">
                      {sale.id.slice(-8).toUpperCase()}
                    </code>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-slate-900 leading-tight">
                        {sale.user.name || "Usuario"}
                      </span>
                      <span className="text-[10px] text-slate-400 leading-tight truncate max-w-30">
                        {sale.user.email}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="secondary" className="bg-slate-100 text-slate-600 font-bold">
                      {sale._count.items}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs font-semibold text-slate-600 uppercase">
                      {sale.paymentMethod === "CASH" ? "Efectivo" : 
                       sale.paymentMethod === "CARD" ? "Tarjeta" : 
                       sale.paymentMethod}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="font-sora font-bold text-slate-900">
                      {formatMXN(sale.totalAmount)}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <button
                      onClick={() => router.push(`/reportes/detalles/ventas/${sale.id}`)}
                      className="text-brand-blue hover:text-brand-700 hover:bg-blue-50 p-2 rounded-lg inline-flex items-center justify-center transition-colors"
                      title="Ver detalle de venta"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </TableCell>
                  {session?.user?.role === "SUPER_ADMIN" && (
                    <TableCell className="text-center">
                      <button
                        onClick={() => handleDeleteClick(sale.id)}
                        disabled={deleting === sale.id}
                        className="opacity-100 group-hover:opacity-100 transition-opacity disabled:opacity-50 text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-lg inline-flex items-center justify-center"
                      >
                        {deleting === sale.id ? (
                          <Loader className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Diálogo de Confirmación de Eliminación */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Confirmas la eliminación?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará la venta permanentemente. No se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
              }}
              className="bg-red-500 hover:bg-red-600 focus:ring-red-500"
            >
              Sí, eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
