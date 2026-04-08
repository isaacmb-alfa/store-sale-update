"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SegmentForm } from "@/components/segmentos/SegmentForm";
import { SegmentsTable } from "@/components/segmentos/SegmentsTable";
import { Segment } from "@/lib/types";
import { Plus, AlertCircle, Loader } from "lucide-react";

export default function SegmentsPage() {
  const router = useRouter();
  const [segments, setSegments] = useState<Array<Segment & { categoryCount?: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedSegment, setSelectedSegment] = useState<Segment | null>(null);

  // Cargar segmentos
  const loadSegments = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/segments");
      if (!response.ok) throw new Error("Error al cargar segmentos");
      const data = await response.json();
      setSegments(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSegments();
  }, []);

  const handleOpenForm = (segment?: Segment) => {
    setSelectedSegment(segment || null);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setSelectedSegment(null);
    setIsFormOpen(false);
  };

  const handleSubmitForm = async (data: Omit<Segment, "id">) => {
    try {
      const method = selectedSegment ? "PUT" : "POST";
      const url = selectedSegment
        ? `/api/segments/${selectedSegment.id}`
        : "/api/segments";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Error al guardar");
      }

      await loadSegments();
    } catch (err) {
      throw err;
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const response = await fetch(`/api/segments/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Error al eliminar");
      }

      await loadSegments();
    } catch (err) {
      throw err;
    }
  };

  const existingSlugs = segments.map((seg) => seg.slug);

  return (
    <div className="space-y-6 px-5 pt-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Segmentos</h1>
          <p className="text-gray-600 mt-2">
            Organiza las categorías en segmentos
          </p>
        </div>
        <Button
          onClick={() => handleOpenForm()}
          className="gap-2"
          disabled={loading}
        >
          <Plus className="w-4 h-4" />
          Nuevo Segmento
        </Button>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Loading State */}
      {loading ? (
        <Card className="p-12 flex items-center justify-center gap-3">
          <Loader className="w-5 h-5 animate-spin text-blue-600" />
          <span className="text-gray-600">Cargando segmentos...</span>
        </Card>
      ) : (
        <Card className="px-5">
          <SegmentsTable
            segments={segments}
            onEdit={handleOpenForm}
            onDelete={handleDelete}
            isLoading={loading}
          />
        </Card>
      )}

      {/* Form Dialog */}
      <SegmentForm
        isOpen={isFormOpen}
        onClose={handleCloseForm}
        onSubmit={handleSubmitForm}
        segment={selectedSegment || undefined}
        existingSlugs={existingSlugs}
      />
    </div>
  );
}
