"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

const breadcrumbConfig: Record<string, { label: string; href?: string }> = {
  "/dashboard": { label: "Dashboard", href: "/dashboard" },
  "/inventario": { label: "Inventario", href: "/inventario" },
  "/ventas": { label: "Ventas", href: "/ventas" },
  "/precios": { label: "Precios", href: "/precios" },
  "/reportes": { label: "Reportes", href: "/reportes" },
};

export function Breadcrumbs() {
  const pathname = usePathname();
  
  // Obtener el primer segmento del path (ej: /inventario)
  const basePath = "/" + pathname.split("/")[1];
  const config = breadcrumbConfig[basePath];

  if (!config) return null;

  return (
    <div className="flex items-center gap-1 text-sm text-slate-600">
      <Link 
        href="/dashboard"
        className="flex items-center gap-1 hover:text-slate-900 transition-colors"
      >
        <Home size={16} />
        <span>Inicio</span>
      </Link>
      <ChevronRight size={16} className="text-slate-400" />
      <span className="text-slate-900 font-medium">{config.label}</span>
    </div>
  );
}
