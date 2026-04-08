"use client";

import { useState, useRef } from "react";
import { Download, Upload, FileJson, FileX } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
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
import { toast } from "sonner";
import { Product } from "@/lib/types";
import {
  exportProductsToCSV,
  exportProductsToExcel,
  importProductsFromCSV,
  importProductsFromExcel,
} from "@/lib/export-import";

interface ProductExportImportProps {
  products: Product[];
  categories: any[];
  onImport: (importedProducts: Partial<Product>[]) => Promise<void>;
  isLoading?: boolean;
}

export function ProductExportImport({
  products,
  categories,
  onImport,
  isLoading = false,
}: ProductExportImportProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importedProducts, setImportedProducts] = useState<Partial<Product>[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const handleExportCSV = () => {
    try {
      exportProductsToCSV(
        products,
        `productos-backup-${new Date().toISOString().slice(0, 10)}.csv`
      );
      toast.success("CSV descargado correctamente");
    } catch (error) {
      toast.error("Error al descargar CSV");
      console.error(error);
    }
  };

  const handleExportExcel = async () => {
    try {
      await exportProductsToExcel(
        products,
        `productos-backup-${new Date().toISOString().slice(0, 10)}.xlsx`
      );
      toast.success("Excel descargado correctamente");
    } catch (error) {
      toast.error("Error al descargar Excel - asegúrate de tener la librería XLSX instalada");
      console.error(error);
    }
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setImportError(null);

    try {
      let products: Partial<Product>[] = [];

      if (file.name.endsWith(".csv")) {
        products = await importProductsFromCSV(file);
      } else if (file.name.endsWith(".xlsx") || file.name.endsWith(".xls")) {
        products = await importProductsFromExcel(file);
      } else {
        throw new Error("Formato de archivo no soportado. Usa CSV o XLSX.");
      }

      // Mapear categoryId basado en categoryName
      const categoryMap = new Map(categories.map((c: any) => [c.name, c.id]));

      const productsWithCategoryId = products.map((p) => ({
        ...p,
        categoryId: p.categoryName ? categoryMap.get(p.categoryName) || "" : "",
      }));

      setImportedProducts(productsWithCategoryId);
      setImportDialogOpen(true);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Error al importar archivo";
      setImportError(msg);
      toast.error(msg);
    } finally {
      setIsProcessing(false);
      // Resetear input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleConfirmImport = async () => {
    setIsProcessing(true);
    try {
      await onImport(importedProducts);
      toast.success(`${importedProducts.length} productos importados correctamente`);
      setImportDialogOpen(false);
      setImportedProducts([]);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Error al importar productos";
      toast.error(msg);
      setImportError(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            disabled={isLoading || isProcessing}
            className="gap-2"
          >
            <Download size={16} />
            <span className="hidden sm:inline">Descargar/Importar</span>
            <span className="sm:hidden">↓/↑</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Descargar Backup</DropdownMenuLabel>
          <DropdownMenuItem onClick={handleExportCSV}>
            <FileX className="mr-2 h-4 w-4" />
            <span>Descargar como CSV</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleExportExcel}>
            <FileJson className="mr-2 h-4 w-4" />
            <span>Descargar como Excel</span>
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuLabel>Importar Productos</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
            <Upload className="mr-2 h-4 w-4" />
            <span>Importar CSV o Excel</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.xlsx,.xls"
        onChange={handleFileSelect}
        className="hidden"
      />

      <AlertDialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <AlertDialogContent className="max-w-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Importación de Productos</AlertDialogTitle>
            <AlertDialogDescription>
              Se importarán {importedProducts.length} productos de la lista. Los productos
              duplicados por SKU se actualizarán automáticamente.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {importError && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3 text-sm text-red-800">
              {importError}
            </div>
          )}

          <div className="max-h-96 overflow-y-auto">
            <div className="space-y-2">
              {importedProducts.slice(0, 10).map((product, index) => (
                <div key={index} className="bg-slate-50 p-3 rounded-md text-sm">
                  <div className="font-medium">{product.name}</div>
                  <div className="text-xs text-slate-600">
                    SKU: {product.sku} | Categoría: {product.categoryName || "Sin asignar"}
                  </div>
                </div>
              ))}
              {importedProducts.length > 10 && (
                <div className="text-sm text-slate-600 text-center py-2">
                  +{importedProducts.length - 10} productos más...
                </div>
              )}
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmImport}
              disabled={isProcessing}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isProcessing ? "Importando..." : "Confirmar Importación"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
