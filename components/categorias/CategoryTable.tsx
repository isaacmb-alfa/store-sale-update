"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { useState, useMemo } from "react";
import { Category } from "@/lib/types";
import { useSegments } from "@/hooks/useSegments";
import { cn } from "@/lib/utils";
import { Pencil2Icon, TrashIcon } from "@radix-ui/react-icons";

interface CategoryTableProps {
  categories: Category[];
  onEdit: (category: Category) => void;
  onDelete: (id: string) => Promise<void>;
  loading?: boolean;
}

export function CategoryTable({
  categories,
  onEdit,
  onDelete,
  loading = false,
}: CategoryTableProps) {
  const { segments } = useSegments();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Crear mapa de segmentos para búsqueda rápida
  const segmentMap = useMemo(() => {
    const map = new Map();
    segments.forEach((seg) => {
      map.set(seg.id, seg);
    });
    return map;
  }, [segments]);

  const getSegment = (segmentId: string) => {
    return segmentMap.get(segmentId) || null;
  };

  const handleDeleteClick = (category: Category) => {
    // Prevent deletion if category has products
    if (category.productCount && category.productCount > 0) {
      alert(
        `No se puede eliminar. Esta categoría tiene ${category.productCount} producto(s)`
      );
      return;
    }
    setCategoryToDelete(category);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!categoryToDelete) return;

    setDeleting(true);
    try {
      await onDelete(categoryToDelete.id);
      setDeleteDialogOpen(false);
      setCategoryToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  if (categories.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <p>No hay categorías. ¡Crea una para comenzar!</p>
      </div>
    );
  }

  return (
    <>
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Segmento</TableHead>
              <TableHead>Margen</TableHead>
              <TableHead>Productos</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map((category) => (
              <TableRow key={category.id}>
                <TableCell className="font-medium">{category.name}</TableCell>
                <TableCell className="text-sm text-gray-600">
                  <code className="bg-gray-100 px-2 py-1 rounded">
                    {category.slug}
                  </code>
                </TableCell>
                <TableCell>
                  {(() => {
                    const segment = getSegment(category.segmentId);
                    return segment ? (
                      <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium", segment.color, segment.textColor)}>
                        {segment.name}
                      </span>
                    ) : (
                      <Badge variant="outline" className="font-normal">Sin segmento</Badge>
                    );
                  })()}
                </TableCell>
                <TableCell>
                  <span className="font-medium">
                    {(category.marginPercentage * 100).toFixed(0)}%
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">
                    {category.productCount || 0}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex gap-2 justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit(category)}
                      disabled={loading || deleting}
                    >
                      <Pencil2Icon className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteClick(category)}
                      disabled={
                        loading ||
                        deleting ||
                        !!(category.productCount && category.productCount > 0)
                      }
                    >
                      <TrashIcon className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar categoría?</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que quieres eliminar "{categoryToDelete?.name}"?
              Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-3 justify-end">
            <AlertDialogCancel disabled={deleting}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? "Eliminando..." : "Eliminar"}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
