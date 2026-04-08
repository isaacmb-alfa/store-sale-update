"use client";
import { useState, useCallback, useEffect } from "react";
import { Category } from "@/lib/types";

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch categories from API
  const fetchCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/categories");
      if (!response.ok) throw new Error("Failed to fetch categories");
      const data = await response.json();
      setCategories(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error fetching categories";
      setError(message);
      console.error("Error fetching categories:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load categories on mount
  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // Add new category
  const addCategory = useCallback(
    async (categoryData: Omit<Category, "id" | "productCount">) => {
      try {
        const response = await fetch("/api/categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(categoryData),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to create category");
        }

        const newCategory = await response.json();
        setCategories((prev) => [...prev, newCategory]);
        return newCategory;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Error creating category";
        setError(message);
        throw err;
      }
    },
    []
  );

  // Update category
  const updateCategory = useCallback(
    async (id: string, updates: Partial<Omit<Category, "id" | "productCount">>) => {
      try {
        const response = await fetch(`/api/categories/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to update category");
        }

        const updatedCategory = await response.json();
        setCategories((prev) =>
          prev.map((cat) => (cat.id === id ? { ...cat, ...updatedCategory } : cat))
        );
        return updatedCategory;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Error updating category";
        setError(message);
        throw err;
      }
    },
    []
  );

  // Delete category
  const deleteCategory = useCallback(async (id: string) => {
    try {
      const response = await fetch(`/api/categories/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to delete category");
      }

      setCategories((prev) => prev.filter((cat) => cat.id !== id));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error deleting category";
      setError(message);
      throw err;
    }
  }, []);

  // Get category by ID
  function getCategoryById(id: string): Category | undefined {
    return categories.find((cat) => cat.id === id);
  }

  // Get category by segment
  function getCategoryBySegment(segmentId: string): Category | undefined {
    return categories.find((cat) => cat.segmentId === segmentId);
  }

  return {
    categories,
    loading,
    error,
    fetchCategories,
    addCategory,
    updateCategory,
    deleteCategory,
    getCategoryById,
    getCategoryBySegment,
  };
}
