"use client";

import { Segment } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Edit2, Trash2, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface SegmentsTableProps {
  segments: Array<Segment & { categoryCount?: number }>;
  onEdit: (segment: Segment) => void;
  onDelete: (id: string) => Promise<void>;
  isLoading?: boolean;
}

export function SegmentsTable({
  segments,
  onEdit,
  onDelete,
  isLoading = false,
}: SegmentsTableProps) {
  const [segmentToDelete, setSegmentToDelete] = useState<{
    id: string;
    name: string;
    categoryCount: number;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleDeleteConfirm = async () => {
    if (!segmentToDelete) return;

    setIsDeleting(true);
    setDeleteError(null);

    try {
      await onDelete(segmentToDelete.id);
      setSegmentToDelete(null);
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : "Error al eliminar"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (segments.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No hay segmentos creados aún</p>
      </div>
    );
  }

  return (
    <>
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead>Nombre</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Color</TableHead>
              <TableHead className="text-center">Categorías</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {segments.map((segment) => (
              <TableRow key={segment.id} className="hover:bg-gray-50">
                <TableCell className="font-medium">{segment.name}</TableCell>
                <TableCell className="text-gray-600">
                  <code className="bg-gray-100 px-2 py-1 rounded text-sm">
                    {segment.slug}
                  </code>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-6 h-6 rounded border ${segment.color}`}
                    />
                    <span className="text-sm text-gray-600">
                      {segment.color}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  <span className="inline-block bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-semibold">
                    {segment.categoryCount || 0}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex gap-2 justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit(segment)}
                      disabled={isLoading}
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setSegmentToDelete({
                          id: segment.id,
                          name: segment.name,
                          categoryCount: segment.categoryCount || 0,
                        })
                      }
                      disabled={isLoading}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Delete confirmation dialog */}
      <AlertDialog
        open={!!segmentToDelete}
        onOpenChange={(open) => {
          if (!open) {
            setSegmentToDelete(null);
            setDeleteError(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              Confirmar eliminación
            </AlertDialogTitle>
            <AlertDialogDescription>
              {segmentToDelete && segmentToDelete.categoryCount > 0 ? (
                <div className="space-y-2">
                  <p>
                    No se puede eliminar <strong>{segmentToDelete.name}</strong>{" "}
                    porque tiene {segmentToDelete.categoryCount} categoría(s)
                    asociada(s).
                  </p>
                  <p className="text-sm text-gray-600">
                    Primero debes eliminar o reasignar todas las categorías de
                    este segmento.
                  </p>
                </div>
              ) : (
                <p>
                  ¿Estás seguro que quieres eliminar el segmento{" "}
                  <strong>{segmentToDelete?.name}</strong>? Esta acción no se
                  puede deshacer.
                </p>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div>
            {deleteError && (
              <Alert variant="destructive" className="mb-4">
                <AlertTriangle className="w-4 h-4" />
                <AlertDescription>{deleteError}</AlertDescription>
              </Alert>
            )}
          </div>
          <div className="flex gap-3">
            <AlertDialogCancel disabled={isDeleting}>
              Cancelar
            </AlertDialogCancel>
            {segmentToDelete && segmentToDelete.categoryCount === 0 && (
              <AlertDialogAction
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="bg-red-600 hover:bg-red-700"
              >
                {isDeleting ? "Eliminando..." : "Eliminar"}
              </AlertDialogAction>
            )}
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
