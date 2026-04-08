"use client";
import { useState, useCallback, useEffect } from "react";

export interface Segment {
  id: string;
  name: string;
  slug: string;
  color: string;
  textColor: string;
  description?: string;
  categoryCount?: number;
}

export function useSegments() {
  const [segments, setSegments] = useState<Segment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSegments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/segments");
      if (!response.ok) throw new Error("Failed to fetch segments");
      const data = await response.json();
      setSegments(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error fetching segments";
      setError(message);
      console.error("Error fetching segments:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSegments();
  }, [fetchSegments]);

  const addSegment = useCallback(
    async (segmentData: Omit<Segment, "id" | "categoryCount">) => {
      try {
        const response = await fetch("/api/segments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(segmentData),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to create segment");
        }

        const newSegment = await response.json();
        setSegments((prev) => [...prev, newSegment]);
        return newSegment;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Error creating segment";
        setError(message);
        throw err;
      }
    },
    []
  );

  const updateSegment = useCallback(
    async (id: string, updates: Partial<Omit<Segment, "id" | "categoryCount">>) => {
      try {
        const response = await fetch(`/api/segments/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to update segment");
        }

        const updatedSegment = await response.json();
        setSegments((prev) =>
          prev.map((seg) => (seg.id === id ? { ...seg, ...updatedSegment } : seg))
        );
        return updatedSegment;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Error updating segment";
        setError(message);
        throw err;
      }
    },
    []
  );

  const deleteSegment = useCallback(async (id: string) => {
    try {
      const response = await fetch(`/api/segments/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to delete segment");
      }

      setSegments((prev) => prev.filter((seg) => seg.id !== id));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error deleting segment";
      setError(message);
      throw err;
    }
  }, []);

  return {
    segments,
    loading,
    error,
    fetchSegments,
    addSegment,
    updateSegment,
    deleteSegment,
  };
}
