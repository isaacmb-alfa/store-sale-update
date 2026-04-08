"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Product, Category } from "@/lib/types";
import { formatMXN, cn } from "@/lib/utils";
import { usePrices } from "@/hooks/usePrices";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Plus, 
  Minus, 
  Trash2, 
  ShoppingCart, 
  Search, 
  Barcode, 
  CheckCircle2, 
  X,
  CreditCard,
  Banknote,
  Navigation
} from "lucide-react";
import { toast } from "sonner";
import { CheckoutModal } from "./CheckoutModal";

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export function VentasPOS() {
  const { products, categories, loading, error, refetch } = usePrices();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("Todos");
  const [showCheckout, setShowCheckout] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastSaleData, setLastSaleData] = useState<{ total: number; change: number | null }>({ total: 0, change: null });

  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // Filtrar productos
  const filteredProducts = products.filter(p => {
    const matchesQuery = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                        p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        (p.barcode && p.barcode.includes(searchQuery));
    
    if (activeCategory === "Todos") return matchesQuery;
    
    const cat = categories.find(c => c.name === activeCategory);
    return matchesQuery && p.categoryId === cat?.id;
  });

  const addToCart = useCallback((product: Product) => {
    if (!product.active) {
      toast.error("Producto no activo");
      return;
    }

    if (product.stockQuantity <= 0) {
      toast.error("Sin stock disponible");
      return;
    }

    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stockQuantity) {
          toast.warning("Stock máximo alcanzado");
          return prev;
        }
        return prev.map(item => 
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { id: product.id, name: product.name, price: product.sellingPrice, quantity: 1 }];
    });
    
    // toast.success(`+ ${product.name}`, { duration: 1000, position: "bottom-center" });
  }, []);

  const updateQty = (id: string, delta: number) => {
    const product = products.find(p => p.id === id);
    if (!product) return;

    setCart(prev => {
      const item = prev.find(i => i.id === id);
      if (!item) return prev;

      const newQty = item.quantity + delta;
      if (newQty <= 0) return prev.filter(i => i.id !== id);
      
      if (delta > 0 && newQty > product.stockQuantity) {
        toast.warning("Stock insuficiente");
        return prev;
      }

      return prev.map(i => i.id === id ? { ...i, quantity: newQty } : i);
    });
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const handleBarcodeSubmit = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      const product = products.find(p => p.barcode === barcodeInput || p.sku === barcodeInput);
      if (product) {
        addToCart(product);
        setBarcodeInput("");
      } else {
        toast.error(`Código no encontrado: ${barcodeInput}`);
      }
    }
  };

  const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const handleSaleSuccess = (data: { total: number; change: number | null }) => {
    setLastSaleData(data);
    setCart([]);
    setShowCheckout(false);
    setShowSuccess(true);
    refetch(); // Actualizar stock local
  };

  if (loading && products.length === 0) {
    return <div className="flex items-center justify-center h-full">Cargando productos...</div>;
  }

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-240px)] gap-4 overflow-hidden">
      
      {/* Sidebar: Catálogo */}
      <div className="w-full lg:w-[400px] flex flex-col gap-4 overflow-hidden">
        <Card className="flex flex-col h-full border-slate-200 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-100 flex flex-col gap-3">
            <h2 className="font-semibold text-slate-800 flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400" />
              Inventario
            </h2>
            <div className="relative">
              <Input
                placeholder="Nombre, SKU o Código..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-slate-50 border-slate-200 focus:bg-white transition-all text-sm"
              />
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* Categorías (Chips) */}
          <div className="px-4 py-2 flex gap-2 overflow-x-auto border-b border-slate-50 scrollbar-none">
            {["Todos", ...categories.map(c => c.name)].map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={cn(
                  "px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-all",
                  activeCategory === cat 
                    ? "bg-emerald-600 text-white shadow-sm" 
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <CardContent className="flex-1 overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-slate-200">
            <div className="grid gap-1">
              {filteredProducts.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-sm italic">
                  No se encontraron productos
                </div>
              ) : (
                filteredProducts.map(p => (
                  <button
                    key={p.id}
                    onClick={() => addToCart(p)}
                    className="flex items-center gap-3 p-3 rounded-xl hover:bg-emerald-50 text-left transition-colors border border-transparent hover:border-emerald-100 group active:scale-[0.98]"
                  >
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs uppercase shadow-sm group-hover:bg-emerald-200 transition-colors">
                      {p.name.substring(0, 1)}
                    </div>
                    <div className="flex-1 min-width-0">
                      <div className="font-medium text-slate-800 text-sm truncate">{p.name}</div>
                      <div className="text-[10px] text-slate-500 flex items-center gap-2">
                        {p.sku} 
                        <span className={cn(
                          "px-1.5 rounded-sm", 
                          p.stockQuantity <= p.minStock ? "bg-red-100 text-red-600 font-bold" : "bg-slate-100"
                        )}>
                          Stock: {p.stockQuantity}
                        </span>
                      </div>
                    </div>
                    <div className="font-bold text-slate-900 text-sm">
                      {formatMXN(p.sellingPrice)}
                    </div>
                  </button>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Principal: Venta y Carrito */}
      <div className="flex-1 flex flex-col gap-4 overflow-hidden relative">
        <div className="bg-white rounded-xl border border-emerald-100 flex flex-col h-full overflow-hidden shadow-sm">
          
          {/* Header Venta: Barcode */}
          <div className="p-4 border-b border-emerald-50 bg-emerald-50/20 backdrop-blur-sm">
            <div className="max-w-md">
              <div className="relative group">
                <Input
                  ref={barcodeInputRef}
                  placeholder="Escáner listo... o escribe código"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  onKeyDown={handleBarcodeSubmit}
                  className="pl-11 bg-white border-emerald-200 focus:ring-emerald-500 focus:border-emerald-500 text-emerald-900 font-mono tracking-wider "
                />
                <Barcode className="w-5 h-5 absolute left-3.5 top-2.5 text-emerald-400 group-focus-within:text-emerald-600 transition-colors" />
                <div className="absolute right-3 top-2 flex items-center gap-1 opacity-40 group-focus-within:opacity-100">
                  <span className="text-[10px] font-bold bg-slate-200 px-1 rounded">ENTER</span>
                </div>
              </div>
            </div>
          </div>

          {/* Área de Carrito */}
          <div className="flex-1 overflow-y-auto p-4 scrollbar-thin">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4 opacity-60">
                <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center border-2 border-dashed border-slate-200">
                  <ShoppingCart className="w-10 h-10" />
                </div>
                <div className="text-center">
                  <p className="font-medium">El carrito está vacío</p>
                  <p className="text-xs">Selecciona productos o escanea un código</p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {cart.map(item => (
                  <div key={item.id} className="flex items-center gap-4 p-4 bg-white border border-slate-100 rounded-xl hover:border-emerald-200 transition-all hover:shadow-sm group">
                    <div className="flex-1">
                      <h4 className="font-semibold text-slate-800 text-sm">{item.name}</h4>
                      <p className="text-xs text-slate-500">{formatMXN(item.price)} C/U</p>
                    </div>
                    
                    <div className="flex items-center bg-slate-100 rounded-lg p-1 gap-3">
                      <button 
                        onClick={() => updateQty(item.id, -1)}
                        className="w-7 h-7 rounded-md bg-white text-slate-700 flex items-center justify-center hover:bg-red-50 hover:text-red-600 transition-colors shadow-sm"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-bold text-sm min-w-[20px] text-center">{item.quantity}</span>
                      <button 
                        onClick={() => updateQty(item.id, 1)}
                        className="w-7 h-7 rounded-md bg-white text-slate-700 flex items-center justify-center hover:bg-emerald-50 hover:text-emerald-600 transition-colors shadow-sm"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="text-right min-w-[80px]">
                      <div className="font-bold text-slate-900 text-sm">
                        {formatMXN(item.price * item.quantity)}
                      </div>
                    </div>

                    <button 
                      onClick={() => removeFromCart(item.id)}
                      className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer Pago */}
          <div className="p-6 border-t border-slate-100 bg-slate-50/50">
            <div className="flex items-center justify-between mb-6">
              <div className="text-slate-500 text-sm font-medium">Subtotal estimado</div>
              <div className="text-4xl font-black text-slate-900 font-sora tracking-tighter">
                {formatMXN(totalAmount)}
              </div>
            </div>
            
            <button
              onClick={() => setShowCheckout(true)}
              disabled={cart.length === 0}
              className={cn(
                "w-full py-4 rounded-xl flex items-center justify-center gap-3 font-bold text-lg transition-all shadow-lg active:scale-[0.98]",
                cart.length > 0 
                  ? "bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-200 ring-4 ring-emerald-600/10" 
                  : "bg-slate-200 text-slate-400 cursor-not-allowed"
              )}
            >
              <Navigation className="w-6 h-6 rotate-90" />
              Finalizar Venta
            </button>
          </div>
        </div>

        {/* Modal de Éxito (Overlay) */}
        {showSuccess && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-md transition-all animate-in fade-in duration-300">
            <div className="bg-white border-2 border-emerald-500 rounded-3xl p-10 flex flex-col items-center gap-6 shadow-2xl max-w-sm w-full mx-4 text-center transform scale-100">
              <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center">
                <CheckCircle2 className="w-12 h-12 text-emerald-600" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-slate-900 font-sora">¡Venta Exitosa!</h3>
                <p className="text-slate-500 text-sm">Transacción completada correctamente</p>
              </div>
              
              <div className="w-full space-y-3 py-4 border-y border-slate-100">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Cobrado</span>
                  <span className="font-bold text-slate-900">{formatMXN(lastSaleData.total)}</span>
                </div>
                {lastSaleData.change !== null && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Cambio</span>
                    <span className="font-bold text-emerald-600">{formatMXN(lastSaleData.change)}</span>
                  </div>
                )}
              </div>

              <Button
                onClick={() => setShowSuccess(false)}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white py-6 rounded-2xl font-bold"
              >
                Nueva Venta
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Checkout Modal */}
      {showCheckout && (
        <CheckoutModal
          cartItems={cart}
          total={totalAmount}
          onClose={() => setShowCheckout(false)}
          onSuccess={handleSaleSuccess}
        />
      )}
    </div>
  );
}
