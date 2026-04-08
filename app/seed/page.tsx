"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader, CheckCircle2, AlertCircle, Sprout, BarChart3, ListTodo, Check } from "lucide-react";

export default function SeedPage() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSeed = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/seed", { method: "POST" });
      const data = await response.json();

      if (data.success) {
        setResult(data);
      } else {
        setError(data.error || "Error desconocido");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al conectar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-brand-50 to-slate-100">
      <Card className="w-full max-w-2xl p-8">
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold font-sora mb-2 flex items-center gap-2">
              <Sprout size={32} className="text-emerald-600" />
              Seed de Productos
            </h1>
            <p className="text-slate-600">
              Carga 30 productos de prueba en 6 categorías a la base de datos
            </p>
          </div>

          <Button
            onClick={handleSeed}
            disabled={loading}
            size="lg"
            className="w-full gap-2 bg-brand-500 hover:bg-brand-600 text-teal-500"
          >
            {loading && <Loader size={20} className="animate-spin" />}
            {loading ? "Cargando productos..." : "Ejecutar Seed"}
          </Button>

          {error && (
            <Alert variant="destructive">
              <AlertCircle size={16} />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {result && (
            <div className="space-y-4">
              <Alert className="bg-green-50 border-green-200">
                <CheckCircle2 size={16} className="text-green-600" />
                <AlertDescription className="text-green-800">
                  {result.message}
                </AlertDescription>
              </Alert>

              <Card className="bg-slate-50 p-4">
                <h3 className="font-semibold mb-2 flex items-center gap-2">
                  <BarChart3 size={18} className="text-brand-600" />
                  Estadísticas
                </h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-600">Total Productos:</span>
                    <p className="text-2xl font-bold text-brand-600">
                      {result.stats.totalProducts}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-600">Categorías:</span>
                    <p className="text-2xl font-bold text-brand-600">
                      {result.stats.categories}
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="bg-slate-50 p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <ListTodo size={18} className="text-brand-600" />
                  Resumen por Categoría
                </h3>
                <div className="space-y-2">
                  {result.stats.summary.map((cat: any, idx: number) => (
                    <div
                      key={idx}
                      className="flex justify-between items-center p-2 bg-white rounded border border-slate-200"
                    >
                      <div>
                        <p className="font-medium">{cat.category}</p>
                        <p className="text-xs text-slate-500">
                          {cat.products} productos • {cat.stock} unidades
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-brand-600">
                          {cat.margin}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <p className="text-sm text-slate-600 text-center flex items-center justify-center gap-2">
                <Check size={16} className="text-emerald-600" />
                Ahora puedes acceder a{" "}
                <a
                  href="/inventario"
                  className="text-brand-600 hover:underline font-semibold"
                >
                  Inventario
                </a>{" "}
                para ver los productos cargados
              </p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
