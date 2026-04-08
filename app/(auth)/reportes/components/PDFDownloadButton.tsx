"use client";

import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { generateSalesReport } from "./PDFReport";

interface PDFDownloadButtonProps {
  salesData: {
    sales: any[];
    filter?: {
      dateFrom?: string;
      dateTo?: string;
      productId?: string;
      productName?: string;
    };
  };
}

export function PDFDownloadButton({ salesData }: PDFDownloadButtonProps) {
  const handleDownload = () => {
    if (salesData.sales.length === 0) {
      alert("No hay datos de ventas para descargar");
      return;
    }

    generateSalesReport({
      sales: salesData.sales,
      filter: salesData.filter,
    });
  };

  return (
    <Button
      onClick={handleDownload}
      disabled={salesData.sales.length === 0}
      className="rounded-xl bg-brand-blue text-white font-bold shadow-md hover:bg-blue-800 disabled:opacity-50"
    >
      <Download className="w-4 h-4 mr-2" /> Descargar reporte
    </Button>
  );
}
