"use client";
import { useState, useMemo, useRef, useEffect } from "react";
import { Product, Category } from "@/lib/types";
import { formatMXN, formatPct, cn } from "@/lib/utils";
import { useSegments } from "@/hooks/useSegments";
import { Button } from "@/components/ui/button";
import { StockBadge } from "@/components/inventario/StockBadge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Pencil, Trash2, Edit3, ChevronUp, ChevronDown, ChevronsLeft, ChevronsRight, ChevronLeft, ChevronRight, Check, Copy } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";

type SortColumn = "name" | "costPrice" | "sellingPrice" | "margin" | "stock";
type SortDirection = "asc" | "desc";

interface Props {
  products: Product[];
  categories: Category[];
  onEdit: (p: Product) => void;
  onDelete: (id: string) => void;
  onDuplicate: (p: Product) => void;
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
}

export function ProductTable({ products, categories, onEdit, onDelete, onDuplicate, selectedIds, onSelectionChange }: Props) {
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [sortColumn, setSortColumn] = useState<SortColumn>("name");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const { segments } = useSegments();
  
  // Refs para sincronizar el scroll superior e inferior
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const topScrollRef = useRef<HTMLDivElement>(null);

  // Crear mapas para búsqueda rápida
  const categoryMap = useMemo(() => {
    const map = new Map();
    categories.forEach((cat) => {
      map.set(cat.id, cat);
    });
    return map;
  }, [categories]);

  const segmentMap = useMemo(() => {
    const map = new Map();
    segments.forEach((seg) => {
      map.set(seg.id, seg);
    });
    return map;
  }, [segments]);

  // Ordenar productos
  const sortedProducts = useMemo(() => {
    const sorted = [...products].sort((a, b) => {
      let aValue: any;
      let bValue: any;

      switch (sortColumn) {
        case "name":
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case "costPrice":
          aValue = a.costPrice;
          bValue = b.costPrice;
          break;
        case "sellingPrice":
          aValue = a.sellingPrice;
          bValue = b.sellingPrice;
          break;
        case "margin":
          aValue = ((a.sellingPrice - a.costPrice) / a.sellingPrice) * 100;
          bValue = ((b.sellingPrice - b.costPrice) / b.sellingPrice) * 100;
          break;
        case "stock":
          aValue = a.stockQuantity;
          bValue = b.stockQuantity;
          break;
        default:
          aValue = a.name;
          bValue = b.name;
      }

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });

    return sorted;
  }, [products, sortColumn, sortDirection]);

  // Paginar productos
  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return sortedProducts.slice(startIndex, endIndex);
  }, [sortedProducts, currentPage, itemsPerPage]);

  // Sincronizar scroll entre las dos barras
  const syncScroll = (source: 'top' | 'bottom') => {
    if (!tableContainerRef.current || !topScrollRef.current) return;
    
    if (source === 'top') {
      tableContainerRef.current.scrollLeft = topScrollRef.current.scrollLeft;
    } else {
      topScrollRef.current.scrollLeft = tableContainerRef.current.scrollLeft;
    }
  };

  // Asegurar que el contenido del scroll superior tenga el mismo ancho que la tabla
  useEffect(() => {
    const syncWidths = () => {
      if (tableContainerRef.current && topScrollRef.current) {
        const table = tableContainerRef.current.querySelector('table');
        const dummyContent = topScrollRef.current.querySelector('div');
        if (table && dummyContent) {
          dummyContent.style.width = `${table.offsetWidth}px`;
        }
      }
    };

    syncWidths();
    window.addEventListener('resize', syncWidths);
    return () => window.removeEventListener('resize', syncWidths);
  }, [paginatedProducts]); // Re-sincronizar cuando cambian los datos o la paginación

  const totalPages = Math.ceil(sortedProducts.length / itemsPerPage);

  // Manejar click en header para ordenar
  const handleHeaderClick = (column: SortColumn) => {
    if (sortColumn === column) {
      // Si es la misma columna, alternar dirección
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      // Si es columna diferente, ordenar ascendente
      setSortColumn(column);
      setSortDirection("asc");
    }
    // Volver a página 1 al cambiar ordenamiento
    setCurrentPage(1);
  };

  // Manejar selección de todos los productos en la vista actual
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const allIdsInPage = paginatedProducts.map(p => p.id);
      const newSelected = Array.from(new Set([...selectedIds, ...allIdsInPage]));
      onSelectionChange(newSelected);
    } else {
      const allIdsInPage = paginatedProducts.map(p => p.id);
      const newSelected = selectedIds.filter(id => !allIdsInPage.includes(id));
      onSelectionChange(newSelected);
    }
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    if (checked) {
      onSelectionChange([...selectedIds, id]);
    } else {
      onSelectionChange(selectedIds.filter(i => i !== id));
    }
  };

  const isAllInPageSelected = paginatedProducts.length > 0 && paginatedProducts.every(p => selectedIds.includes(p.id));
  const isSomeInPageSelected = paginatedProducts.some(p => selectedIds.includes(p.id)) && !isAllInPageSelected;

  // Componente header con soporte para click y ordenamiento
  const SortableHeader = ({ label, column }: { label: string; column: SortColumn }) => (
    <th
      className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide cursor-pointer hover:bg-slate-100 transition-colors"
      onClick={() => handleHeaderClick(column)}
    >
      <div className="flex items-center gap-1.5">
        <span>{label}</span>
        {sortColumn === column ? (
          sortDirection === "asc" ? (
            <ChevronUp size={12} className="text-brand-600" />
          ) : (
            <ChevronDown size={12} className="text-brand-600" />
          )
        ) : (
          <div className="w-3" />
        )}
      </div>
    </th>
  );

  return (
    <div className="space-y-4">
      {/* Controles superiores */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-600 font-medium">Mostrar:</span>
          <Select
            value={itemsPerPage.toString()}
            onValueChange={(value) => {
              setItemsPerPage(parseInt(value));
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="w-24 h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="20">20</SelectItem>
              <SelectItem value="50">50</SelectItem>
              <SelectItem value="100">100</SelectItem>
            </SelectContent>
          </Select>
          <span className="text-sm text-slate-500">productos por página</span>
        </div>

        <div className="text-sm text-slate-600 font-medium">
          Total: <span className="text-brand-600">{sortedProducts.length}</span> productos
        </div>
      </div>

      {/* Scrollbar Superior (Dummy) - Solo visible en móvil/tablet */}
      <div 
        ref={topScrollRef}
        onScroll={() => syncScroll('top')}
        className="lg:hidden overflow-x-auto h-3 scrollbar-thin scrollbar-thumb-slate-300/50 scrollbar-track-transparent rounded-full mb-[-10px] z-10"
      >
        {/* Este div interno debe tener el mismo ancho que la tabla real */}
        <div className="h-full" style={{ minWidth: '1000px' }} />
      </div>

      {/* Tabla con scroll horizontal */}
      <div 
        ref={tableContainerRef}
        onScroll={() => syncScroll('bottom')}
        className="bg-white rounded-xl border border-slate-200 overflow-x-auto scrollbar-thin scrollbar-thumb-slate-200/50 scrollbar-track-transparent"
      >
        <table className="w-full text-sm min-w-[1000px] lg:min-w-full">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="w-10 px-4 py-3">
                <Checkbox 
                  checked={isAllInPageSelected || (isSomeInPageSelected ? "indeterminate" : false)}
                  onCheckedChange={(checked) => handleSelectAll(checked === true)}
                  aria-label="Seleccionar todos en esta página"
                />
              </th>
              <SortableHeader label="Producto" column="name" />
              <th className="hidden md:table-cell text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Segmento</th>
              <th
                className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide cursor-pointer hover:bg-slate-100 transition-colors"
                onClick={() => handleHeaderClick("costPrice")}
              >
                <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                  <span>Costo</span>
                  {sortColumn === "costPrice" ? (
                    sortDirection === "asc" ? (
                      <ChevronUp size={12} className="text-brand-600" />
                    ) : (
                      <ChevronDown size={12} className="text-brand-600" />
                    )
                  ) : (
                    <div className="w-3" />
                  )}
                </div>
              </th>
              <th
                className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide cursor-pointer hover:bg-slate-100 transition-colors"
                onClick={() => handleHeaderClick("sellingPrice")}
              >
                <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                  <span>Precio Venta</span>
                  {sortColumn === "sellingPrice" ? (
                    sortDirection === "asc" ? (
                      <ChevronUp size={12} className="text-brand-600" />
                    ) : (
                      <ChevronDown size={12} className="text-brand-600" />
                    )
                  ) : (
                    <div className="w-3" />
                  )}
                </div>
              </th>
              <th
                className="hidden xl:table-cell text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide cursor-pointer hover:bg-slate-100 transition-colors"
                onClick={() => handleHeaderClick("margin")}
              >
                <div className="flex items-center justify-end gap-1.5">
                  <span>Margen</span>
                  {sortColumn === "margin" ? (
                    sortDirection === "asc" ? (
                      <ChevronUp size={12} className="text-brand-600" />
                    ) : (
                      <ChevronDown size={12} className="text-brand-600" />
                    )
                  ) : (
                    <div className="w-3" />
                  )}
                </div>
              </th>
              <th
                className="hidden sm:table-cell text-center px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide cursor-pointer hover:bg-slate-100 transition-colors"
                onClick={() => handleHeaderClick("stock")}
              >
                <div className="flex items-center justify-center gap-1.5">
                  <span>Stock</span>
                  {sortColumn === "stock" ? (
                    sortDirection === "asc" ? (
                      <ChevronUp size={12} className="text-brand-600" />
                    ) : (
                      <ChevronDown size={12} className="text-brand-600" />
                    )
                  ) : (
                    <div className="w-3" />
                  )}
                </div>
              </th>
              <th className="sticky right-0 top-0 z-20 bg-slate-50/95 backdrop-blur-sm border-b border-slate-200 px-4 py-3 shadow-[-8px_0_10px_-5px_rgba(0,0,0,0.05)]" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sortedProducts.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center py-10 text-sm text-slate-400">
                  No se encontraron productos
                </td>
              </tr>
            )}
            {paginatedProducts.map(p => {
              const category = categoryMap.get(p.categoryId);
              const segment = category ? segmentMap.get(category.segmentId) : null;
              const margin = ((p.sellingPrice - p.costPrice) / p.sellingPrice) * 100;

              return (
                <tr key={p.id} className={cn("hover:bg-slate-50/50 transition-colors", selectedIds.includes(p.id) && "bg-brand-50/30")}>
                  <td className="px-4 py-3">
                    <Checkbox 
                      checked={selectedIds.includes(p.id)}
                      onCheckedChange={(checked) => handleSelectOne(p.id, checked === true)}
                      aria-label={`Seleccionar ${p.name}`}
                    />
                  </td>
                   <td className="px-4 py-3 min-w-[200px]">
                    <p className="font-medium text-slate-800 wrap-break-word">{p.name}</p>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">{p.sku}</p>
                  </td>
                  <td className="hidden md:table-cell px-4 py-3">
                    {segment ? (
                      <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium", segment.color, segment.textColor)}>
                        {segment.name}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Sin categoría</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600 whitespace-nowrap">{formatMXN(p.costPrice)}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <span className="font-semibold text-slate-800">{formatMXN(p.sellingPrice)}</span>
                    {p.priceIsManual && (
                      <span title="Precio manual">
                        <Edit3 size={14} className="inline-block ml-1 text-slate-400" aria-hidden="true" />
                      </span>
                    )}
                  </td>
                  <td className="hidden xl:table-cell px-4 py-3 text-right">
                    <span className={cn("font-semibold", margin >= 40 ? "text-emerald-600" : margin >= 25 ? "text-amber-600" : "text-red-500")}>
                      {formatPct(margin)}
                    </span>
                  </td>
                  <td className="hidden sm:table-cell px-4 py-3 text-center whitespace-nowrap">
                    <div className="flex flex-col items-center gap-1">
                      <StockBadge quantity={p.stockQuantity} minStock={p.minStock} />
                      <span className="text-xs text-slate-400">{p.stockQuantity}&nbsp;{p.unit}s</span>
                    </div>
                  </td>
                  <td className="sticky right-0 z-10 bg-white/95 backdrop-blur-sm group-hover:bg-slate-50/95 px-4 py-3 text-right shadow-[-8px_0_10px_-5px_rgba(0,0,0,0.05)] transition-colors">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDuplicate(p)}
                        className="h-8 w-8 p-0 hover:text-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500"
                        title="Duplicar producto"
                        aria-label={`Duplicar producto ${p.name}`}
                      >
                        <Copy size={14} className="text-slate-500 hover:text-blue-500" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEdit(p)}
                        className="h-8 w-8 p-0 focus-visible:ring-2 focus-visible:ring-brand-500"
                        aria-label={`Editar producto ${p.name}`}
                      >
                        <Pencil size={14} className="text-slate-500" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDelete(p.id)}
                        className="h-8 w-8 p-0 hover:text-red-500 focus-visible:ring-2 focus-visible:ring-red-500"
                        aria-label={`Eliminar producto ${p.name}`}
                      >
                        <Trash2 size={14} className="text-slate-500 hover:text-red-500" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Paginador */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-slate-600">
            Mostrando <span className="font-semibold">{(currentPage - 1) * itemsPerPage + 1}</span> a{" "}
            <span className="font-semibold">{Math.min(currentPage * itemsPerPage, sortedProducts.length)}</span> de{" "}
            <span className="font-semibold">{sortedProducts.length}</span> productos
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="h-8 px-2"
              aria-label="Primera página"
            >
              <ChevronsLeft size={14} />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="h-8 px-2"
              aria-label="Página anterior"
            >
              <ChevronLeft size={14} />
            </Button>

            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <Button
                  key={page}
                  variant={currentPage === page ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentPage(page)}
                  className={cn(
                    "h-8 w-8 p-0",
                    currentPage === page && "bg-brand-600 hover:bg-brand-700 text-white"
                  )}
                  aria-label={`Página ${page}`}
                  aria-current={currentPage === page ? "page" : undefined}
                >
                  {page}
                </Button>
              ))}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="h-8 px-2"
              aria-label="Página siguiente"
            >
              <ChevronRight size={14} />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className="h-8 px-2"
              aria-label="Última página"
            >
              <ChevronsRight size={14} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
