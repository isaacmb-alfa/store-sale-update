"use client";
import { useState, useEffect } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useProducts } from "@/hooks/useProducts";
import { ProductTable } from "@/components/inventario/ProductTable";
import { ProductForm } from "@/components/inventario/ProductForm";
import { ProductExportImport } from "@/components/inventario/ProductExportImport";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Search, AlertTriangle, Loader, Check, Info } from "lucide-react";
import { Product } from "@/lib/types";
import { useActionButton } from "@/components/layout/ActionButtonContext";
import { toast } from "sonner";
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

export default function InventarioPage() {
  const { products, categories, addProduct, updateProduct, deleteProduct, deleteProducts, importProducts, loading, error } = useProducts();
  const { setActionButton } = useActionButton();
  const [search, setSearch] = useState("");
  const [isFormOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  
  // Estados para el diálogo de confirmación
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);

  // Registrar el botón de acción cuando se monta el componente
  useEffect(() => {
    setActionButton({
      label: "Nuevo Producto",
      icon: <Plus size={18} />,
      onClick: () => {
        setEditingProduct(null);
        setFormOpen(true);
        setFormError(null);
      },
    });

    // Limpiar el botón cuando se desmonta
    return () => setActionButton(undefined);
  }, [setActionButton]);

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase())
  );

  function handleEdit(product: Product) {
    setEditingProduct(product);
    setFormOpen(true);
  }

  function handleDuplicate(product: Product) {
    // Al duplicar, pasamos los datos pero con ID vacío para que se trate como creación
    setEditingProduct({
      ...product,
      id: "",
      name: `${product.name} (copia)`,
      sku: "", // Forzar regeneración de SKU
    });
    setFormOpen(true);
  }

  async function handleFormSubmit(data: Omit<Product, "id" | "suggestedPrice">) {
    setFormError(null);
    setIsSubmitting(true);
    try {
      if (editingProduct && editingProduct.id) {
        await updateProduct(editingProduct.id, data);
      } else {
        await addProduct(data);
      }
      setFormOpen(false);
      setEditingProduct(null);
      toast.success(editingProduct ? 'Producto actualizado correctamente' : 'Producto creado correctamente', {
        icon: <Check className="text-emerald-500" />,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al guardar el producto';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleDelete(id: string) {
    setProductToDelete(id);
    setDeleteConfirmOpen(true);
  }

  async function confirmDelete() {
    if (!productToDelete) return;

    try {
      await deleteProduct(productToDelete);
      setSelectedIds(prev => prev.filter(i => i !== productToDelete));
      toast.success('Producto eliminado correctamente');
    } catch (err) {
      console.error('Error deleting product:', err);
      toast.error('No se pudo eliminar el producto');
    } finally {
      setDeleteConfirmOpen(false);
      setProductToDelete(null);
    }
  }

  async function confirmBulkDelete() {
    try {
      const count = selectedIds.length;
      await deleteProducts(selectedIds);
      setSelectedIds([]);
      toast.success(`${count} productos eliminados correctamente`, {
        description: 'Algunos productos podrían haber sido desactivados en lugar de eliminados si tenían historial.',
      });
    } catch (err) {
      console.error('Error deleting products:', err);
      toast.error('Error al realizar la eliminación masiva');
    } finally {
      setBulkDeleteConfirmOpen(false);
    }
  }

  async function handleImportProducts(importedProducts: Partial<Product>[]) {
    setIsImporting(true);
    try {
      await importProducts(importedProducts);
      toast.success(`${importedProducts.length} productos importados correctamente`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al importar productos';
      console.error('Error importing products:', err);
      toast.error(msg);
      throw err;
    } finally {
      setIsImporting(false);
    }
  }

  return (
    <div className="p-6 pt-8 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Inventario</h1>
          <p className="text-sm text-slate-500 mt-2">
            {loading ? 'Cargando...' : `${products.length} productos registrados`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {selectedIds.length > 0 && (
            <Button
              onClick={() => setBulkDeleteConfirmOpen(true)}
              variant="destructive"
              className="gap-2 px-4 py-2 font-medium rounded-lg shadow-sm shadow-red-100 transition-all duration-300 bg-red-500 hover:bg-red-600 hover:cursor-pointer animate-in fade-in slide-in-from-right-2"
            >
              <Trash2 size={18} />
              Borrar prod select. ({selectedIds.length})
            </Button>
          )}
          <ProductExportImport
            products={products}
            categories={categories}
            onImport={handleImportProducts}
            isLoading={isImporting || loading}
          />
          <Button
            onClick={() => {
              setEditingProduct(null);
              setFormOpen(true);
              setFormError(null);
            }}
            className="gap-2 px-4 py-2 bg-brand-blue hover:bg-brand-blue/90 text-white font-medium rounded-lg transition-all duration-300 shadow-md hover:cursor-pointer"
          >
            <Plus size={18} />
            Nuevo Producto
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTriangle size={16} />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center gap-2">
            <Loader size={32} className="text-brand-blue animate-spin" />
            <p className="text-slate-500">Cargando productos...</p>
          </div>
        </div>
      ) : (
        <>
          <div className="relative max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Buscar por nombre o SKU…"
              className="pl-9 text-sm"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <ProductTable
            products={filtered}
            categories={categories}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onDuplicate={handleDuplicate}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
          />
        </>
      )}

      <ProductForm
        open={isFormOpen}
        onClose={() => { setFormOpen(false); setEditingProduct(null); setFormError(null); }}
        onSubmit={handleFormSubmit}
        categories={categories}
        initialData={editingProduct}
        isLoading={isSubmitting}
        error={formError}
        existingProducts={products}
      />

      {/* Diálogos de Confirmación */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Confirmas la eliminación?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción intentará borrar el producto. Si el producto tiene historial de ventas, 
              será desactivado automáticamente para conservar tus reportes.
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

      <AlertDialog open={bulkDeleteConfirmOpen} onOpenChange={setBulkDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar {selectedIds.length} productos?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminarán o desactivarán todos los productos seleccionados. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={(e) => {
                e.preventDefault();
                confirmBulkDelete();
              }}
              className="bg-red-500 hover:bg-red-600 focus:ring-red-500"
            >
              Sí, eliminar todos
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
