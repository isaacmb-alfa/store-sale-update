"use client";

import { useState } from "react";
import { Product, Category } from "@/lib/types";
import { formatMXN } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Download, ArrowUpDown } from "lucide-react";

interface ProductPriceTableProps {
  products: Product[];
  categories: Category[];
}

type SortField = "name" | "price" | "stock" | "category";

export function ProductPriceTable({
  products,
  categories,
}: ProductPriceTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [isGenerating, setIsGenerating] = useState(false);

  // Filtrar productos
  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Ordenar productos
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    let aVal: string | number = "";
    let bVal: string | number = "";

    const categoryA = categories.find((c) => c.id === a.categoryId)?.name || "";
    const categoryB = categories.find((c) => c.id === b.categoryId)?.name || "";

    switch (sortField) {
      case "name":
        aVal = a.name.toLowerCase();
        bVal = b.name.toLowerCase();
        break;
      case "price":
        aVal = a.sellingPrice;
        bVal = b.sellingPrice;
        break;
      case "stock":
        aVal = a.stockQuantity;
        bVal = b.stockQuantity;
        break;
      case "category":
        aVal = categoryA.toLowerCase();
        bVal = categoryB.toLowerCase();
        break;
    }

    if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
    if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
    return 0;
  });

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const handleDownloadPDF = async () => {
    setIsGenerating(true);
    try {
      // Importar dinámicamente para evitar problemas de SSR
      const { default: jsPDF } = await import("jspdf");
      const { default: autoTable } = await import("jspdf-autotable");

      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      // Título
      doc.setFontSize(18);
      doc.text("Lista de Precios", 14, 20);
      
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Generado el: ${new Date().toLocaleDateString()} a las ${new Date().toLocaleTimeString()}`, 14, 28);
      doc.text(`${products.length} productos en catálogo`, 14, 33);

      // Tabla de productos
      const tableData = sortedProducts.map(p => {
        const cat = categories.find(c => c.id === p.categoryId)?.name || "Sin categoría";
        return [
          p.name,
          formatMXN(p.sellingPrice),
          cat,
          p.sku,
          `${p.stockQuantity} ${p.unit || 'uds'}`
        ];
      });

      autoTable(doc, {
        startY: 40,
        head: [['Producto', 'Precio', 'Categoría', 'SKU', 'Stock']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [16, 185, 129] }, // Emerald-600
        styles: { fontSize: 9, cellPadding: 3 },
        columnStyles: {
          3: { halign: 'right', fontStyle: 'bold' },
          4: { halign: 'right' }
        },
        didDrawPage: (data) => {
          // Pie de página
          const str = `Página ${(doc as any).internal.getNumberOfPages()}`;
          doc.setFontSize(10);
          const pageSize = doc.internal.pageSize;
          const pageHeight = pageSize.height ? pageSize.height : pageSize.getHeight();
          doc.text(str, data.settings.margin.left, pageHeight - 10);
        }
      });

      doc.save(`lista-precios-${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error("Error generating PDF:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Búsqueda y controles */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end">
        <div className="flex-1">
          <label className="text-sm font-medium text-slate-600">
            Buscar producto
          </label>
          <Input
            placeholder="Por nombre o SKU..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="mt-2"
          />
        </div>

        <Button
          onClick={handleDownloadPDF}
          disabled={isGenerating}
          className="bg-brand-blue hover:bg-brand-blue/90 text-white"
        >
          <Download className="w-4 h-4 mr-2" />
          {isGenerating ? "Generando..." : "Descargar PDF"}
        </Button>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-x-auto">
        <table
          className="w-full text-sm"
        >
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">
                <button
                  onClick={() => toggleSort("name")}
                  className="flex items-center gap-2 hover:text-slate-800"
                >
                  Producto
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">
                <button
                  onClick={() => toggleSort("category")}
                  className="flex items-center gap-2 hover:text-slate-800"
                >
                  Categoría
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">
                <button
                  onClick={() => toggleSort("price")}
                  className="flex items-center gap-2 hover:text-slate-800 ml-auto"
                >
                  Precio
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">
                <button
                  onClick={() => toggleSort("stock")}
                  className="flex items-center gap-2 hover:text-slate-800 ml-auto"
                >
                  Stock
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sortedProducts.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                  No hay productos
                </td>
              </tr>
            ) : (
              sortedProducts.map((product) => {
                const category = categories.find(
                  (c) => c.id === product.categoryId
                );
                return (
                  <tr key={product.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{product.name}</p>
                      <p className="text-xs text-slate-400">{product.sku}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {category?.name || "Sin categoría"}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-800">
                      {formatMXN(product.sellingPrice)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">
                      {product.stockQuantity} unidades
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Resumen */}
      <div className="text-sm text-slate-600">
        Mostrando {sortedProducts.length} de {products.length} productos
      </div>
    </div>
  );
}
