"use client";

import { useState, useEffect } from "react";
import { useCategories } from "@/hooks/useCategories";
import { CategoryForm } from "@/components/categorias/CategoryForm";
import { CategoryTable } from "@/components/categorias/CategoryTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Category } from "@/lib/types";
import { PlusIcon, CrossCircledIcon} from "@radix-ui/react-icons";

export default function CategoriasPage() {
  const { categories, loading, error, addCategory, updateCategory, deleteCategory } =
    useCategories();

  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Filter categories based on search
  const filteredCategories = categories.filter(
    (cat) =>
      cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cat.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAdd = () => {
    setEditingCategory(null);
    setSubmitError(null);
    setFormOpen(true);
  };

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    setSubmitError(null);
    setFormOpen(true);
  };

  const handleFormSubmit = async (data: Omit<Category, "id" | "productCount">) => {
    setSubmitError(null);
    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, data);
      } else {
        await addCategory(data);
      }
      setFormOpen(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error al guardar";
      setSubmitError(message);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteCategory(id);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error al eliminar";
      setSubmitError(message);
    }
  };

  // Auto-clear submitError after 5 seconds
  useEffect(() => {
    if (submitError) {
      const timer = setTimeout(() => {
        setSubmitError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [submitError]);

  return (
    <div className="space-y-6 px-5 pt-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Categorías</h1>
          <p className="text-gray-600 mt-2">
            Gestiona las categorías de productos
          </p>
        </div>
        <Button onClick={handleAdd} disabled={loading}>
          <PlusIcon className="w-4 h-4 mr-2" />
          Nueva Categoría
        </Button>
      </div>

      {/* Errors */}
      {error && (
        <Alert className="bg-red-50 border-red-200">
          <CrossCircledIcon className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">{error}</AlertDescription>
        </Alert>
      )}

      {submitError && (
        <Alert className="bg-red-50 border-red-200">
          <CrossCircledIcon className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            {submitError}
          </AlertDescription>
        </Alert>
      )}

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Buscar Categorías</CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            placeholder="Buscar por nombre o slug..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            disabled={loading}
          />
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            {filteredCategories.length} Categoría{filteredCategories.length !== 1 ? "s" : ""}
          </CardTitle>
          <CardDescription>
            Total: {categories.length} | Encontradas: {filteredCategories.length}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <CategoryTable
              categories={filteredCategories}
              onEdit={handleEdit}
              onDelete={handleDelete}
              loading={loading}
            />
          )}
        </CardContent>
      </Card>

      {/* Form Modal */}
      <CategoryForm
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingCategory(null);
          setSubmitError(null);
        }}
        onSubmit={handleFormSubmit}
        category={editingCategory || undefined}
        existingSlugs={categories.map((c) => c.slug)}
      />
    </div>
  );
}
