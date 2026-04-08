"use client";

import { useEffect, useState } from "react";
import { useSegments } from "@/hooks/useSegments";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { Category } from "@/lib/types";

interface CategoryFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Omit<Category, "id" | "productCount">) => Promise<void>;
  category?: Category;
  existingSlugs?: string[];
}

export function CategoryForm({
  isOpen,
  onClose,
  onSubmit,
  category,
  existingSlugs = [],
}: CategoryFormProps) {
  const { segments, loading: segmentsLoading } = useSegments();

  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    segmentId: "",
    marginPercentage: 0.5,
    description: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [slugError, setSlugError] = useState("");

  useEffect(() => {
    if (category) {
      setFormData({
        name: category.name,
        slug: category.slug,
        segmentId: category.segmentId || "",
        marginPercentage: category.marginPercentage,
        description: category.description || "",
      });
    } else {
      setFormData({
        name: "",
        slug: "",
        segmentId: segments.length > 0 ? segments[0].id : "",
        marginPercentage: 0.5,
        description: "",
      });
    }
    setErrors({});
    setSlugError("");
  }, [category, isOpen, segments]);

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    setFormData((prev) => ({
      ...prev,
      name,
      slug: generateSlug(name),
    }));
    if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
  };

  const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const slug = e.target.value.toLowerCase();
    setFormData((prev) => ({ ...prev, slug }));

    const isDuplicate =
      existingSlugs.some((s) => s === slug) &&
      (!category || category.slug !== slug);

    if (isDuplicate) {
      setSlugError("Este slug ya existe");
    } else {
      setSlugError("");
    }

    if (errors.slug) setErrors((prev) => ({ ...prev, slug: "" }));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) newErrors.name = "El nombre es requerido";
    if (!formData.slug.trim()) newErrors.slug = "El slug es requerido";
    if (slugError) newErrors.slug = slugError;
    if (!formData.segmentId) newErrors.segmentId = "El segmento es requerido";
    if (formData.marginPercentage < 0)
      newErrors.marginPercentage = "El margen no puede ser negativo";
    if (formData.marginPercentage > 5)
      newErrors.marginPercentage = "El margen no puede ser mayor a 500%";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    setLoading(true);
    try {
      await onSubmit({
        name: formData.name,
        slug: formData.slug,
        segmentId: formData.segmentId,
        marginPercentage: formData.marginPercentage,
        description: formData.description,
      });
      onClose();
    } catch (error) {
      console.error("Error submitting form:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {category ? "Editar Categoría" : "Nueva Categoría"}
          </DialogTitle>
          <DialogDescription>
            {category
              ? "Actualiza los datos de la categoría"
              : "Crea una nueva categoría para organizar productos"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Nombre */}
          <div className="space-y-2">
            <Label htmlFor="name">Nombre *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={handleNameChange}
              placeholder="Ej: Chocolates Premium"
              disabled={loading || segmentsLoading}
            />
            {errors.name && (
              <p className="text-sm text-red-500">{errors.name}</p>
            )}
          </div>

          {/* Slug */}
          <div className="space-y-2">
            <Label htmlFor="slug">Slug *</Label>
            <Input
              id="slug"
              value={formData.slug}
              onChange={handleSlugChange}
              placeholder="ej: chocolates-premium"
              disabled={loading || segmentsLoading}
            />
            {errors.slug && (
              <p className="text-sm text-red-500">{errors.slug}</p>
            )}
            <p className="text-xs text-gray-500">
              ID único para URLs (se genera automáticamente)
            </p>
          </div>

          {/* Segmento */}
          <div className="space-y-2">
            <Label htmlFor="segmentId">Segmento *</Label>
            {segments.length === 0 ? (
              <Alert className="bg-amber-50 border-amber-200">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-amber-800">
                  No hay segmentos disponibles. Crea uno primero.
                </AlertDescription>
              </Alert>
            ) : (
              <Select
                value={formData.segmentId}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, segmentId: value }))
                }
                disabled={loading || segmentsLoading}
              >
                <SelectTrigger id="segmentId">
                  <SelectValue placeholder="Selecciona un segmento" />
                </SelectTrigger>
                <SelectContent>
                  {segments.map((seg) => (
                    <SelectItem key={seg.id} value={seg.id}>
                      {seg.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {errors.segmentId && (
              <p className="text-sm text-red-500">{errors.segmentId}</p>
            )}
          </div>

          {/* Margen */}
          <div className="space-y-2">
            <Label htmlFor="marginPercentage">Margen de Ganancia *</Label>
            <div className="flex items-center gap-2">
              <Input
                id="marginPercentage"
                type="number"
                step="0.01"
                min="0"
                value={formData.marginPercentage}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    marginPercentage: parseFloat(e.target.value) || 0,
                  }))
                }
                disabled={loading || segmentsLoading}
              />
              <span className="text-sm font-medium text-gray-600">
                ({(formData.marginPercentage * 100).toFixed(0)}%)
              </span>
            </div>
            {errors.marginPercentage && (
              <p className="text-sm text-red-500">{errors.marginPercentage}</p>
            )}
            <p className="text-xs text-gray-500">
              Margen a aplicar automáticamente a productos de esta categoría
            </p>
          </div>

          {/* Descripción */}
          <div className="space-y-2">
            <Label htmlFor="description">Descripción</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="Descripción opcional de la categoría"
              rows={3}
              disabled={loading || segmentsLoading}
            />
          </div>

          {/* Botones */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading || segmentsLoading}
            >
              Cancelar
            </Button>
            <Button 
              type="submit" 
              disabled={loading || segmentsLoading || segments.length === 0}
            >
              {loading
                ? "Guardando..."
                : category
                  ? "Actualizar"
                  : "Crear Categoría"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
