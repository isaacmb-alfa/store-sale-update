import { Product } from "./types";

/**
 * Exporta productos a formato CSV
 */
export function exportProductsToCSV(products: Product[], filename: string = "productos-backup.csv"): void {
  // Define las columnas que se exportarán
  const headers = [
    "ID",
    "SKU",
    "Nombre",
    "Categoría",
    "Segmento",
    "Precio Costo",
    "Precio Venta",
    "Precio Sugerido",
    "Stock Actual",
    "Stock Mínimo",
    "Unidad",
    "Código de Barras",
    "Activo",
    "Precio Manual",
  ];

  // Crear las filas de datos
  const rows = products.map((product) => [
    product.id,
    product.sku,
    product.name,
    product.categoryName || "",
    product.segmentName || "",
    product.costPrice,
    product.sellingPrice,
    product.suggestedPrice,
    product.stockQuantity,
    product.minStock,
    product.unit,
    product.barcode || "",
    product.active ? "Sí" : "No",
    product.priceIsManual ? "Sí" : "No",
  ]);

  // Crear el contenido CSV
  const csvContent = [
    headers.join(","),
    ...rows.map((row) =>
      row
        .map((cell) => {
          const cellStr = String(cell);
          // Escapar comillas y envolver en comillas si contiene comas
          if (cellStr.includes(",") || cellStr.includes('"') || cellStr.includes("\n")) {
            return `"${cellStr.replace(/"/g, '""')}"`;
          }
          return cellStr;
        })
        .join(",")
    ),
  ].join("\n");

  // Crear blob y descargar
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  downloadFile(blob, filename);
}

/**
 * Exporta productos a formato Excel (XLSX)
 * Usa ExcelJS para generar archivos Excel actualizados y seguros
 */
export async function exportProductsToExcel(
  products: Product[],
  filename: string = "productos-backup.xlsx"
): Promise<void> {
  const ExcelJS = await import("exceljs");
  const { Workbook } = ExcelJS.default;

  const workbook = new Workbook();
  const worksheet = workbook.addWorksheet("Productos");

  const headers = [
    "ID",
    "SKU",
    "Nombre",
    "Categoría",
    "Segmento",
    "Precio Costo",
    "Precio Venta",
    "Precio Sugerido",
    "Stock Actual",
    "Stock Mínimo",
    "Unidad",
    "Código de Barras",
    "Activo",
    "Precio Manual",
  ];

  // Agregar encabezados
  worksheet.addRow(headers);

  // Formatear encabezados
  const headerRow = worksheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF366092" } };
  headerRow.alignment = { horizontal: "center", vertical: "middle" };

  // Agregar datos
  products.forEach((product) => {
    worksheet.addRow([
      product.id,
      product.sku,
      product.name,
      product.categoryName || "",
      product.segmentName || "",
      product.costPrice,
      product.sellingPrice,
      product.suggestedPrice,
      product.stockQuantity,
      product.minStock,
      product.unit,
      product.barcode || "",
      product.active ? "Sí" : "No",
      product.priceIsManual ? "Sí" : "No",
    ]);
  });

  // Ajustar ancho de columnas
  const columnWidths = [12, 12, 25, 15, 12, 12, 12, 14, 12, 12, 10, 15, 10, 13];
  worksheet.columns.forEach((column, index) => {
    column.width = columnWidths[index];
  });

  // Agregar filtros automáticos
  worksheet.autoFilter.from = { row: 1, column: 1 };
  worksheet.autoFilter.to = { row: products.length + 1, column: headers.length };

  // Generar buffer y descargar
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  downloadFile(blob, filename);
}

/**
 * Importa productos desde un archivo CSV
 */
export function importProductsFromCSV(file: File): Promise<Partial<Product>[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const csv = event.target?.result as string;
        const lines = csv.split("\n").filter((line) => line.trim());

        if (lines.length < 2) {
          reject(new Error("El archivo CSV está vacío"));
          return;
        }

        const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());

        // Mapeo de índices de columnas
        const columnMap = {
          sku: headers.indexOf("sku"),
          nombre: headers.findIndex((h) => h.includes("nombre")),
          categoria: headers.findIndex((h) => h.includes("categoría")),
          segmento: headers.indexOf("segmento"),
          "precio costo": headers.indexOf("precio costo"),
          "precio venta": headers.indexOf("precio venta"),
          "precio sugerido": headers.indexOf("precio sugerido"),
          "stock actual": headers.indexOf("stock actual"),
          "stock mínimo": headers.indexOf("stock mínimo"),
          unidad: headers.findIndex((h) => h.includes("unidad")),
          "código de barras": headers.indexOf("código de barras"),
          activo: headers.findIndex((h) => h.includes("activo")),
          "precio manual": headers.indexOf("precio manual"),
        };

        const products: Partial<Product>[] = [];

        for (let i = 1; i < lines.length; i++) {
          const line = lines[i];
          if (!line.trim()) continue;

          // Parser mejorado para CSV con comillas
          const cells = parseCSVLine(line);

          const getCell = (colIndex: number) => cells[colIndex]?.trim() || "";

          const product: Partial<Product> = {
            sku: getCell(columnMap.sku),
            name: getCell(columnMap.nombre),
            categoryId: "", // Se debe mapear desde categoryName o categoría en el servidor
            categoryName: getCell(columnMap.categoria),
            segmentName: getCell(columnMap.segmento),
            costPrice: parseFloat(getCell(columnMap["precio costo"])) || 0,
            sellingPrice: parseFloat(getCell(columnMap["precio venta"])) || 0,
            suggestedPrice: parseFloat(getCell(columnMap["precio sugerido"])) || 0,
            stockQuantity: parseInt(getCell(columnMap["stock actual"]), 10) || 0,
            minStock: parseInt(getCell(columnMap["stock mínimo"]), 10) || 0,
            unit: (getCell(columnMap.unidad) as any) || "pieza",
            barcode: getCell(columnMap["código de barras"]) || undefined,
            active: getCell(columnMap.activo).toLowerCase() === "sí",
            priceIsManual: getCell(columnMap["precio manual"]).toLowerCase() === "sí",
          };

          if (product.sku && product.name) {
            products.push(product);
          }
        }

        if (products.length === 0) {
          reject(new Error("No se encontraron productos válidos en el archivo"));
          return;
        }

        resolve(products);
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = () => {
      reject(new Error("Error al leer el archivo"));
    };

    reader.readAsText(file);
  });
}

/**
 * Importa productos desde un archivo Excel
 */
export async function importProductsFromExcel(file: File): Promise<Partial<Product>[]> {
  const ExcelJS = await import("exceljs");
  const { Workbook } = ExcelJS.default;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = async (event) => {
      try {
        const data = event.target?.result as ArrayBuffer;
        const workbook = new Workbook();
        await workbook.xlsx.load(data);

        const worksheet = workbook.worksheets[0];
        if (!worksheet) {
          reject(new Error("No se encontró hoja de trabajo en el archivo Excel"));
          return;
        }

        // Obtener filas del worksheet
        const rows = worksheet.getSheetValues() as any[][];

        if (rows.length < 2) {
          reject(new Error("El archivo Excel está vacío"));
          return;
        }

        // Procesar encabezados (primera fila, índice 1 es vacío en ExcelJS)
        const headers = (rows[1] as string[]).map((h) => h ? h.toString().toLowerCase().trim() : "");

        // Mapeo de índices de columnas
        const columnMap = {
          sku: headers.indexOf("sku") + 1,
          nombre: headers.findIndex((h) => h.includes("nombre")) + 1,
          categoria: headers.findIndex((h) => h.includes("categoría")) + 1,
          segmento: headers.indexOf("segmento") + 1,
          "precio costo": headers.indexOf("precio costo") + 1,
          "precio venta": headers.indexOf("precio venta") + 1,
          "precio sugerido": headers.indexOf("precio sugerido") + 1,
          "stock actual": headers.indexOf("stock actual") + 1,
          "stock mínimo": headers.indexOf("stock mínimo") + 1,
          unidad: headers.findIndex((h) => h.includes("unidad")) + 1,
          "código de barras": headers.indexOf("código de barras") + 1,
          activo: headers.findIndex((h) => h.includes("activo")) + 1,
          "precio manual": headers.indexOf("precio manual") + 1,
        };

        const products: Partial<Product>[] = [];

        // Procesar datos (comenzar desde la fila 3, ya que fila 1 es vacía en ExcelJS)
        for (let i = 2; i < rows.length; i++) {
          const row = rows[i] as any[];
          if (!row || row.length === 0) continue;

          const getCell = (colIndex: number) => {
            const value = row[colIndex];
            return value ? String(value).trim() : "";
          };

          const sku = getCell(columnMap.sku);
          const name = getCell(columnMap.nombre);

          if (sku && name) {
            const product: Partial<Product> = {
              sku,
              name,
              categoryId: "",
              categoryName: getCell(columnMap.categoria),
              segmentName: getCell(columnMap.segmento),
              costPrice: parseFloat(getCell(columnMap["precio costo"])) || 0,
              sellingPrice: parseFloat(getCell(columnMap["precio venta"])) || 0,
              suggestedPrice: parseFloat(getCell(columnMap["precio sugerido"])) || 0,
              stockQuantity: parseInt(getCell(columnMap["stock actual"]), 10) || 0,
              minStock: parseInt(getCell(columnMap["stock mínimo"]), 10) || 0,
              unit: (getCell(columnMap.unidad) as any) || "pieza",
              barcode: getCell(columnMap["código de barras"]) || undefined,
              active: getCell(columnMap.activo).toLowerCase() === "sí",
              priceIsManual: getCell(columnMap["precio manual"]).toLowerCase() === "sí",
            };

            products.push(product);
          }
        }

        if (products.length === 0) {
          reject(new Error("No se encontraron productos válidos en el archivo"));
          return;
        }

        resolve(products);
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = () => {
      reject(new Error("Error al leer el archivo"));
    };

    reader.readAsArrayBuffer(file);
  });
}

/**
 * Parser mejorado para CSV que maneja comillas
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"';
        i++; // Saltar el siguiente "
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }

  result.push(current);
  return result;
}

/**
 * Descarga un archivo
 */
function downloadFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
