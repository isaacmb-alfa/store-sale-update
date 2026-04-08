"use client";

import { usePrices } from "@/hooks/usePrices";
import dynamic from "next/dynamic";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle } from "lucide-react";

// Importación dinámica para evitar errores con jsPDF/fflate en el lado del servidor o durante el build con Turbopack
const ProductPriceTable = dynamic(
  () => import("@/components/precios/ProductPriceTable").then(mod => mod.ProductPriceTable),
  { 
    ssr: false,
    loading: () => (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    )
  }
);

export default function PreciosPage() {
  const { products, categories, loading, error } = usePrices();

  return (
    <div className="space-y-6 px-5 pt-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Lista de Precios</h1>
        <p className="text-gray-600 mt-2">
          Consulta y descarga la lista de precios y stocks disponibles
        </p>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert className="bg-red-50 border-red-200">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            {error}
          </AlertDescription>
        </Alert>
      )}

      {/* Content */}
      <Card>
        <CardHeader>
          <CardTitle>Productos</CardTitle>
          <CardDescription>
            {products.length} productos disponibles
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <ProductPriceTable products={products} categories={categories} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
