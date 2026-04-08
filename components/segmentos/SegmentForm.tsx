"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Segment } from "@/lib/types";

const COLOR_OPTIONS = [
  { label: "Ambar", value: "bg-amber-100", text: "text-amber-800" },
  { label: "Azul", value: "bg-blue-100", text: "text-blue-800" },
  { label: "Piedra", value: "bg-stone-100", text: "text-stone-800" },
  { label: "Verde", value: "bg-green-100", text: "text-green-800" },
  { label: "Rojo", value: "bg-red-100", text: "text-red-800" },
  { label: "Rosa", value: "bg-pink-100", text: "text-pink-800" },
  { label: "Púrpura", value: "bg-purple-100", text: "text-purple-800" },
  { label: "Indigo", value: "bg-indigo-100", text: "text-indigo-800" },
  { label: "Esmeralda", value: "bg-emerald-100", text: "text-emerald-800" },
  { label: "Gris", value: "bg-gray-100", text: "text-gray-800" },
];

interface SegmentFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Omit<Segment, "id">) => Promise<void>;
  segment?: Segment;
  existingSlugs?: string[];
}

export function SegmentForm({
  isOpen,
  onClose,
  onSubmit,
  segment,
  existingSlugs = [],
}: SegmentFormProps) {
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    color: "bg-emerald-100",
    textColor: "text-emerald-800",
    description: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [slugError, setSlugError] = useState("");

  useEffect(() => {
    if (segment) {
      setFormData({
        name: segment.name,
        slug: segment.slug,
        color: segment.color,
        textColor: segment.textColor,
        description: segment.description || "",
      });
    } else {
      setFormData({
        name: "",
        slug: "",
        color: "bg-emerald-100",
        textColor: "text-emerald-800",
        description: "",
      });
    }
    setErrors({});
    setSlugError("");
  }, [segment, isOpen]);

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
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
      (!segment || segment.slug !== slug);

    if (isDuplicate) {
      setSlugError("Este slug ya existe");
    } else {
      setSlugError("");
    }

    if (errors.slug) setErrors((prev) => ({ ...prev, slug: "" }));
  };

  const handleColorChange = (value: string) => {
    const selected = COLOR_OPTIONS.find((opt) => opt.value === value);
    if (selected) {
      setFormData((prev) => ({
        ...prev,
        color: selected.value,
        textColor: selected.text,
      }));
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) newErrors.name = "El nombre es requerido";
    if (!formData.slug.trim()) newErrors.slug = "El slug es requerido";
    if (slugError) newErrors.slug = slugError;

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
        color: formData.color,
        textColor: formData.textColor,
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
            {segment ? "Editar Segmento" : "Nuevo Segmento"}
          </DialogTitle>
          <DialogDescription>
            {segment
              ? "Actualiza los datos del segmento"
              : "Crea un nuevo segmento para organizar categorías"}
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
              placeholder="Ej: Dulces Sueltos"
              disabled={loading}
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
              placeholder="ej: dulces_sueltos"
              disabled={loading}
            />
            {errors.slug && (
              <p className="text-sm text-red-500">{errors.slug}</p>
            )}
            <p className="text-xs text-gray-500">
              ID único para el sistema (se genera automáticamente)
            </p>
          </div>

          {/* Color */}
          <div className="space-y-2">
            <Label htmlFor="color">Color *</Label>
            <div className="grid grid-cols-5 gap-2">
              {COLOR_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleColorChange(option.value)}
                  className={`h-12 rounded border-2 flex items-center justify-center transition ${
                    formData.color === option.value
                      ? "border-gray-800 ring-2 ring-offset-2 ring-blue-600"
                      : "border-gray-200 hover:border-gray-400"
                  } ${option.value}`}
                  title={option.label}
                >
                  <span className={`text-xs font-semibold ${option.text}`}>
                    {option.label.substring(0, 1)}
                  </span>
                </button>
              ))}
            </div>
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
              placeholder="Describe este segmento (opcional)"
              disabled={loading}
              rows={3}
            />
          </div>

          {/* Vista previa */}
          <div className="space-y-2">
            <Label>Vista Previa</Label>
            <div
              className={`p-4 rounded ${formData.color} ${formData.textColor}`}
            >
              <p className="font-semibold">{formData.name || "Nombre"}</p>
              <p className="text-sm opacity-75">
                {formData.description || "Descripción"}
              </p>
            </div>
          </div>

          {/* Botones */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? "Guardando..." : "Guardar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
