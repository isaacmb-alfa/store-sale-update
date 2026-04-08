"use client";
import { useEffect, useState } from "react";
import { Product, Category } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { calcSuggestedPrice } from "@/lib/types";
import { formatMXN, generateSKU, isSkuUnique } from "@/lib/utils";
import {
  AlertTriangle,
  Plus,
  Edit,
  TrendingUp,
  DollarSign,
  Lightbulb,
  Package,
  Target,
  Droplet,
  Scale,
  Save,
  Check,
} from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: Omit<Product, "id" | "suggestedPrice">) => void;
  categories: Category[];
  initialData: Product | null;
  isLoading?: boolean;
  error?: string | null;
  existingProducts?: Product[];
}

const DEFAULT_FORM = {
  name: "",
  sku: "",
  categoryId: "",
  costPrice: 0,
  sellingPrice: 0,
  stockQuantity: 0,
  minStock: 10,
  unit: "pieza" as Product["unit"],
  active: true,
  priceIsManual: false,
};

export function ProductForm({ 
  open, 
  onClose, 
  onSubmit, 
  categories, 
  initialData,
  isLoading = false,
  error = null,
  existingProducts = [],
}: Props) {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [skuErrorMessage, setSkuErrorMessage] = useState<string | null>(null);
  const [isSkuManuallyEdited, setIsSkuManuallyEdited] = useState(false);
  
  // Estados para calculadora por paquete
  const [packagePrice, setPackagePrice] = useState<number | "">("");
  const [piecesPerPackage, setPiecesPerPackage] = useState<number | "">("");

  useEffect(() => {
    if (initialData) {
      setForm({
        name: initialData.name,
        sku: initialData.sku,
        categoryId: initialData.categoryId,
        costPrice: initialData.costPrice,
        sellingPrice: initialData.sellingPrice,
        stockQuantity: initialData.stockQuantity,
        minStock: initialData.minStock,
        unit: initialData.unit,
        active: initialData.active,
        priceIsManual: initialData.priceIsManual,
      });
      setIsSkuManuallyEdited(false);
    } else {
      setForm(DEFAULT_FORM);
      setIsSkuManuallyEdited(false);
    }
    setSkuErrorMessage(null);
  }, [initialData, open]);

  // Auto-generar SKU cuando cambia el nombre (si no fue editado manualmente)
  useEffect(() => {
    if (!isSkuManuallyEdited && form.name.length >= 3) {
      const existingSkus = existingProducts.map(p => p.sku);
      const newSku = generateSKU(form.name, existingSkus);
      setForm(f => ({ ...f, sku: newSku }));
      setSkuErrorMessage(null);
    }
  }, [form.name, isSkuManuallyEdited, existingProducts]);

  const selectedCat = categories.find(c => c.id === form.categoryId);
  const suggested = selectedCat
    ? calcSuggestedPrice(form.costPrice, selectedCat.marginPercentage)
    : null;

  // Efecto para calcular costo desde paquete
  useEffect(() => {
    if (typeof packagePrice === 'number' && typeof piecesPerPackage === 'number' && piecesPerPackage > 0) {
      const unitCost = packagePrice / piecesPerPackage;
      setForm(f => ({ ...f, costPrice: Number(unitCost.toFixed(2)) }));
    }
  }, [packagePrice, piecesPerPackage]);

  function handleSkuChange(value: string) {
    setForm(f => ({ ...f, sku: value }));
    setIsSkuManuallyEdited(true);
    
    // Validar que sea único
    const existingSkus = existingProducts.map(p => p.sku);
    const isUnique = isSkuUnique(value, existingSkus, initialData?.sku);
    
    if (!isUnique) {
      setSkuErrorMessage(`El SKU "${value.toUpperCase()}" ya existe. Por favor, usa otro.`);
    } else {
      setSkuErrorMessage(null);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    // Validación final del SKU
    if (!form.sku.trim()) {
      setSkuErrorMessage("El SKU no puede estar vacío");
      return;
    }
    
    const existingSkus = existingProducts.map(p => p.sku);
    const isUnique = isSkuUnique(form.sku, existingSkus, initialData?.sku);
    
    if (!isUnique) {
      setSkuErrorMessage(`El SKU "${form.sku.toUpperCase()}" ya existe. Por favor, usa otro.`);
      return;
    }
    
    onSubmit(form);
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="w-full max-w-2xl p-0 gap-0 max-h-[90vh] overflow-hidden flex flex-col border-none shadow-2xl rounded-2xl">
        <DialogHeader className="px-8 py-8 border-b border-slate-200 bg-linear-to-br from-slate-50 to-white">
          <DialogTitle className="font-sora text-xl flex items-center gap-2">
            {initialData ? (
              <>
                <Edit size={24} className="text-brand-600" />
                Editar Producto
              </>
            ) : (
              <>
                <Plus size={24} className="text-brand-600" />
                Nuevo Producto
              </>
            )}
          </DialogTitle>
          <DialogDescription className="mt-1 text-slate-600">
            {initialData 
              ? "Modifica los datos del producto. Los cambios se aplicarán inmediatamente." 
              : "Completa la información del nuevo producto. El precio se calculará automáticamente según el margen de categoría."
            }
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-8 py-8">

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Nombre y SKU */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="font-semibold">Nombre del Producto</Label>
                <Input
                  id="name"
                  placeholder="ej. Snickers 50g"
                  className="h-10"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sku" className="font-semibold flex items-center justify-between">
                  <span>Código SKU</span>
                  {isSkuManuallyEdited && (
                    <span className="text-xs font-normal text-slate-500">Editado manualmente</span>
                  )}
                </Label>
                <Input
                  id="sku"
                  placeholder="ej. CHO-001"
                  className={`h-10 uppercase ${
                    skuErrorMessage ? "border-red-500 focus-visible:ring-red-500" : ""
                  }`}
                  value={form.sku}
                  onChange={e => handleSkuChange(e.target.value)}
                  required
                />
                {skuErrorMessage && (
                  <p className="text-xs text-red-600 font-medium">{skuErrorMessage}</p>
                )}
              </div>
            </div>

            {/* Categoría */}
            <div className="space-y-2">
              <Label className="font-semibold">Categoría / Segmento</Label>
              <Select
                value={form.categoryId}
                onValueChange={v => setForm(f => ({ ...f, categoryId: v }))}
              >
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Selecciona una categoría" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(cat => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name} ({(cat.marginPercentage * 100).toFixed(0)}% margen)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedCat && (
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                  <TrendingUp size={14} className="text-brand-600" />
                  Margen configurado: <span className="font-semibold text-brand-600">{(selectedCat.marginPercentage * 100).toFixed(0)}%</span>
                </p>
              )}
            </div>

            {/* Precios */}
            <div className="space-y-3 p-4 bg-slate-50 rounded-lg border border-slate-200">
              <p className="font-semibold text-slate-900 flex items-center gap-2">
                <DollarSign size={18} className="text-brand-600" />
                Configuración de Precios e Inventario
              </p>
              
              {/* Calculadora por Paquete */}
              <div className="p-4 bg-white rounded-xl border border-orange-100 shadow-sm space-y-3 mb-2">
                <p className="text-xs font-bold text-orange-600 uppercase tracking-wider flex items-center gap-1">
                  💡 Calculadora por Paquete
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="pkgPrice" className="text-xs text-slate-500">Precio del Paquete</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                      <Input
                        id="pkgPrice"
                        type="number"
                        placeholder="0.00"
                        className="pl-7 h-9 text-sm"
                        value={packagePrice}
                        onChange={e => setPackagePrice(parseFloat(e.target.value) || "")}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pkgPieces" className="text-xs text-slate-500">Piezas por Paquete</Label>
                    <Input
                      id="pkgPieces"
                      type="number"
                      placeholder="1"
                      className="h-9 text-sm"
                      value={piecesPerPackage}
                      onChange={e => setPiecesPerPackage(parseFloat(e.target.value) || "")}
                    />
                  </div>
                </div>
                {typeof packagePrice === 'number' && typeof piecesPerPackage === 'number' && piecesPerPackage > 0 && (
                  <p className="text-[10px] text-emerald-600 font-medium italic">
                    * Calculando automáticamente: ${(packagePrice/piecesPerPackage).toFixed(2)} por unidad
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="costPrice" className="text-sm">Precio de Costo (MXN)</Label>
                  <Input
                    id="costPrice"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0.00"
                    className="h-10 text-lg font-semibold"
                    value={form.costPrice}
                    onChange={e => setForm(f => ({ ...f, costPrice: parseFloat(e.target.value) || 0 }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sellingPrice" className="text-sm">Precio de Venta (MXN)</Label>
                  <Input
                    id="sellingPrice"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0.00"
                    className="h-10 text-lg font-semibold text-brand-600"
                    value={form.sellingPrice}
                    onChange={e => setForm(f => ({ ...f, sellingPrice: parseFloat(e.target.value) || 0, priceIsManual: true }))}
                  />
                </div>
              </div>
              
              {suggested !== null && (
                <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded flex items-center justify-between gap-3">
                  <p className="text-xs text-blue-900">
                    <span className="font-semibold flex items-center gap-1"><Lightbulb size={14} className="text-blue-600" /> Sugerencia:</span> {formatMXN(suggested)} 
                    {form.sellingPrice > 0 && form.sellingPrice !== suggested && (
                      <span className="ml-2 font-semibold">
                        (Tu precio: <span className="text-brand-600 font-bold">{formatMXN(form.sellingPrice)}</span>)
                      </span>
                    )}
                  </p>
                  <Button 
                    type="button"
                    size="sm"
                    variant="link"
                    className="h-auto p-0 text-blue-700 font-bold hover:text-blue-800 text-xs decoration-blue-700/30 underline-offset-4"
                    onClick={() => setForm(f => ({ ...f, sellingPrice: suggested, priceIsManual: false }))}
                  >
                    Usar sugerencia
                  </Button>
                </div>
              )}
            </div>

            {/* Stock */}
            <div className="space-y-3 p-4 bg-slate-50 rounded-lg border border-slate-200">
              <p className="font-semibold text-slate-900 flex items-center gap-2">
                <Package size={18} className="text-brand-600" />
                Stock e Inventario
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="stockQuantity" className="text-sm">Stock Actual (unidades)</Label>
                  <Input
                    id="stockQuantity"
                    type="number"
                    min={0}
                    placeholder="0"
                    className="h-10"
                    value={form.stockQuantity}
                    onChange={e => setForm(f => ({ ...f, stockQuantity: parseInt(e.target.value) || 0 }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="minStock" className="text-sm">Stock Mínimo (alerta)</Label>
                  <Input
                    id="minStock"
                    type="number"
                    min={0}
                    placeholder="10"
                    className="h-10"
                    value={form.minStock}
                    onChange={e => setForm(f => ({ ...f, minStock: parseInt(e.target.value) || 0 }))}
                  />
                </div>
              </div>
            </div>

            {/* Unidad */}
            <div className="space-y-2">
              <Label className="font-semibold">Unidad de Medida</Label>
              <Select
                value={form.unit}
                onValueChange={v => setForm(f => ({ ...f, unit: v as Product["unit"] }))}
              >
                <SelectTrigger className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pieza">
                    <div className="flex items-center gap-2">
                      <Target size={16} className="text-brand-600" />
                      Pieza
                    </div>
                  </SelectItem>
                  <SelectItem value="litro">
                    <div className="flex items-center gap-2">
                      <Droplet size={16} className="text-blue-600" />
                      Litro
                    </div>
                  </SelectItem>
                  <SelectItem value="gramo">
                    <div className="flex items-center gap-2">
                      <Scale size={16} className="text-slate-600" />
                      Gramo
                    </div>
                  </SelectItem>
                  <SelectItem value="caja">
                    <div className="flex items-center gap-2">
                      <Package size={16} className="text-brand-600" />
                      Caja
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Botones de acción */}
            <div className="flex gap-4 pt-6 mt-4 border-t border-slate-100">
              <Button 
                type="button" 
                variant="ghost" 
                className="flex-1 h-12 text-slate-500 hover:text-slate-700 font-medium transition-colors" 
                onClick={onClose}
                disabled={isLoading}
              >
                Cancelar
              </Button>
              <Button 
                type="submit" 
                className="flex-2 h-12 bg-orange-600 hover:bg-orange-700 text-white font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-orange-200 transition-all active:scale-[0.98]"
                disabled={isLoading || !!skuErrorMessage}
              >
                {isLoading 
                  ? <div className="flex items-center gap-2">
                      <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Procesando...
                    </div>
                  : initialData 
                    ? <>
                        <Save size={18} />
                        Guardar Cambios
                      </> 
                    : <>
                        <Plus size={18} />
                        Crear Producto
                      </>
                }
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
