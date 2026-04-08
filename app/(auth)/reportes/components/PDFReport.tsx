"use client";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { formatMXN } from "@/lib/utils";

interface Sale {
  id: string;
  totalAmount: number;
  paymentMethod: string;
  createdAt: string;
  user: {
    name: string;
    email: string;
  };
  items: Array<{
    product: {
      name: string;
    };
  }>;
  _count: {
    items: number;
  };
}

interface PDFReportProps {
  sales: Sale[];
  filter?: {
    dateFrom?: string;
    dateTo?: string;
    productId?: string;
    productName?: string;
  };
}

export function generateSalesReport(props: PDFReportProps) {
  const { sales, filter } = props;

  // Crear documento PDF
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 10;
  const contentWidth = pageWidth - margin * 2;

  let yPosition = margin;

  // Colores del sitio
  const brandBlue = "#1F4E78"; // brand-blue
  const slateGray = "#475569"; // slate-600

  // Encabezado con logo/marca
  doc.setFillColor(31, 78, 120); // brand-blue
  doc.rect(0, 0, pageWidth, 35, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(20);
  doc.text("🍭 ICAA Store Manager", margin, 15);

  doc.setFontSize(10);
  doc.setFont("Helvetica", "normal");
  doc.text("Reporte Detallado de Ventas", margin, 25);

  yPosition = 40;

  // Información de filtros
  if (filter?.dateFrom || filter?.dateTo || filter?.productName) {
    doc.setFillColor(229, 231, 235); // slate-200
    doc.rect(margin, yPosition, contentWidth, 15, "F");

    doc.setTextColor(31, 78, 120);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9);
    doc.text("FILTRADO POR:", margin + 2, yPosition + 6);

    let filterText = "";
    if (filter.dateFrom && filter.dateTo) {
      const from = format(new Date(filter.dateFrom), "dd MMM yyyy", { locale: es });
      const to = format(new Date(filter.dateTo), "dd MMM yyyy", { locale: es });
      filterText = `Fechas: ${from} - ${to}`;
    } else if (filter.dateFrom) {
      const from = format(new Date(filter.dateFrom), "dd MMM yyyy", { locale: es });
      filterText = `Desde: ${from}`;
    } else if (filter.dateTo) {
      const to = format(new Date(filter.dateTo), "dd MMM yyyy", { locale: es });
      filterText = `Hasta: ${to}`;
    }

    if (filter.productName) {
      if (filterText) filterText += " • ";
      filterText += `Producto: ${filter.productName}`;
    }

    doc.setTextColor(71, 85, 105);
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8);
    doc.text(filterText, margin + 30, yPosition + 6);

    yPosition += 20;
  }

  // Información general
  doc.setTextColor(71, 85, 105);
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(8);
  doc.text(
    `Generado: ${format(new Date(), "dd MMM yyyy HH:mm", { locale: es })}`,
    margin,
    yPosition
  );
  doc.text(
    `Total de ventas: ${sales.length}`,
    pageWidth - margin - 50,
    yPosition
  );

  yPosition += 8;

  // Tabla de ventas
  const tableData = sales.map((sale) => [
    format(new Date(sale.createdAt), "dd MMM HH:mm", { locale: es }),
    sale.id.slice(-8).toUpperCase(),
    sale.user.name || "Usuario",
    sale._count.items.toString(),
    sale.paymentMethod === "CASH"
      ? "Efectivo"
      : sale.paymentMethod === "CARD"
        ? "Tarjeta"
        : sale.paymentMethod,
    formatMXN(sale.totalAmount),
  ]);

  autoTable(doc, {
    startY: yPosition,
    head: [["Fecha", "Folio", "Vendedor", "Items", "Pago", "Total"]],
    body: tableData,
    margin: margin,
    headStyles: {
      fillColor: [31, 78, 120], // brand-blue
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 9,
      halign: "center",
      valign: "middle",
      padding: 3,
    },
    bodyStyles: {
      textColor: [71, 85, 105], // slate-600
      fontSize: 8,
      valign: "middle",
      padding: 2,
    },
    alternateRowStyles: {
      fillColor: [249, 250, 251], // slate-50
    },
    columnStyles: {
      3: { halign: "center" }, // Items
      5: { halign: "right" }, // Total
    },
    didDrawPage: (data) => {
      // Pie de página
      const pageCount = (doc as any).internal.pages.length;
      const currentPage = data.pageNumber;

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(156, 163, 175); // slate-400
      doc.text(
        `Página ${currentPage} de ${pageCount}`,
        pageWidth / 2,
        pageHeight - 5,
        { align: "center" }
      );
    },
  });

  // Total de venta
  const totalSales = sales.reduce((sum, sale) => sum + sale.totalAmount, 0);

  const finalY = (doc as any).lastAutoTable.finalY + 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(31, 78, 120);
  doc.text("TOTAL GENERAL:", pageWidth - margin - 40, finalY);

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(11);
  doc.text(formatMXN(totalSales), pageWidth - margin - 5, finalY, {
    align: "right",
  });

  // Descargar PDF
  const fileName = filter?.productName
    ? `reporte-ventas-${filter.productName.replace(/\s+/g, "-")}.pdf`
    : filter?.dateFrom || filter?.dateTo
      ? `reporte-ventas-${format(new Date(), "yyyy-MM-dd")}.pdf`
      : `reporte-ventas.pdf`;

  doc.save(fileName);
}
