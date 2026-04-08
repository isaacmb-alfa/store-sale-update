"use client";
import { useState } from "react";
import { MOCK_SALES } from "@/lib/mock-data";
import { Sale, SaleItem } from "@/lib/types";

export function useSales() {
  const [sales, setSales] = useState<Sale[]>(MOCK_SALES);

  function registerSale(
    items: SaleItem[],
    paymentMethod: Sale["paymentMethod"],
    notes?: string
  ) {
    const total = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const newSale: Sale = {
      id: `s-${Date.now()}`,
      items,
      total,
      paymentMethod,
      notes,
      userId: "mock-user",
      createdAt: new Date(),
    };
    setSales(prev => [newSale, ...prev]);
    return newSale;
  }

  function cancelSale(id: string) {
    setSales(prev => prev.filter(s => s.id !== id));
  }

  const todaySales = sales.filter(s => {
    const today = new Date();
    const saleDate = new Date(s.createdAt);
    return saleDate.toDateString() === today.toDateString();
  });

  const todayTotal = todaySales.reduce((sum, s) => sum + s.total, 0);

  return { sales, todaySales, todayTotal, registerSale, cancelSale };
}
