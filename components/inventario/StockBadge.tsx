"use client";
import { Badge } from "@/components/ui/badge";
import { StockStatus } from "@/lib/types";
import { stockStatusConfig, cn } from "@/lib/utils";

interface StockBadgeProps {
  quantity: number;
  minStock: number;
  className?: string;
}

export function StockBadge({
  quantity,
  minStock,
  className,
}: StockBadgeProps) {
  // Determinar estado del stock
  const status: StockStatus =
    quantity === 0
      ? "out"
      : quantity <= minStock * 0.5
        ? "critical"
        : quantity <= minStock
          ? "low"
          : "ok";

  const config = stockStatusConfig[status];

  return (
    <Badge
      variant="outline"
      className={cn(
        config.className,
        "font-medium transition-colors duration-200",
        "focus-visible:ring-2 focus-visible:ring-brand-500"
      )}
      aria-label={`Estado de stock: ${config.label}`}
    >
      {config.label}
    </Badge>
  );
}
