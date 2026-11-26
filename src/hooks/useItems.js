import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

/**
 * Mengambil data barang induk beserta kategori, lokasi, dan unit fisiknya.
 * search, categoryId, dan locationId bersifat opsional.
 */
export function useItems({
  search = "",
  categoryId = null,
  locationId = null,
} = {}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      let query = supabase
        .from("items")
        .select(`
          *,
          category:categories!left(id, name),
          location:locations!left(id, name),
          item_units!left(id, condition, status)
        `)
        .order("created_at", { ascending: false });

      const keyword = search.trim();

      if (keyword) {
        query = query.ilike("name", `%${keyword}%`);
      }

      if (categoryId) {
        query = query.eq("category_id", categoryId);
      }

      if (locationId) {
        query = query.eq("location_id", locationId);
      }

      const { data, error: queryError } = await query;

      if (queryError) throw queryError;

      const processed = (data ?? []).map((item) => {
        const units = item.item_units ?? [];

        // Hitung ringkasan kondisi dari item_units
        const baik = units.filter(
          (unit) => unit.condition === "baik"
        ).length;

        const rusak = units.filter(
          (unit) => unit.condition !== "baik"
        ).length;

        // Hitung ringkasan status dari item_units
        const dipinjam = units.filter(
          (unit) => unit.status === "dipinjam"
        ).length;

        const active = units.filter(
          (unit) => unit.status === "active"
        ).length;

        // LOGIKA TOTAL UNIT:
        // Prioritaskan kolom 'quantity' dari database.
        // Jika 'quantity' kosong/0, fallback ke jumlah unit fisik di tabel item_units.
        const totalUnits = (item.quantity && item.quantity > 0) 
          ? item.quantity 
          : units.length;

        return {
          ...item,
          total_units: totalUnits,
          condition_summary: {
            baik,
            rusak,
          },
          status_summary: {
            dipinjam,
            active,
          },
        };
      });

      setItems(processed);

    } catch (err) {
      console.error("Gagal mengambil data items:", err);

      setItems([]);

      setError(
        err?.message ||
        "Terjadi kesalahan saat mengambil data barang."
      );

    } finally {
      setLoading(false);
    }
  }, [search, categoryId, locationId]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  return {
    items,
    loading,
    error,
    refetch: fetchItems,
  };
}