"use client";

import dynamic from "next/dynamic";

// Cargar dinámicamente para evitar problemas con SSR en Recharts
const ReportsHome = dynamic(
  () => import("./components/ReportsHome").then((mod) => mod.ReportsHome),
  { ssr: false }
);

export default function ReportesPage() {
  return (
    <div className="p-6 pt-8 max-w-7xl mx-auto bg-slate-50/30 min-h-full">
      <ReportsHome />
    </div>
  );
}
