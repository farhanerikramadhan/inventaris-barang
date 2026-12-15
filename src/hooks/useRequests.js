import { useEffect, useState, useCallback } from "react";
import { supabase } from "../lib/supabase";
import { useAuthStore } from "../stores/authStore";

export function useRequests({ onlyMine = false, status = null } = {}) {
  const { user, profile } = useAuthStore();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);

    let q = supabase
      .from("item_requests")
      .select(`
        *,
        target_location:target_location_id ( id, name ),
        requester:requester_id ( id, full_name ),
        forwarder:forwarded_by ( id, full_name ),
        approver:approved_by ( id, full_name ),
        rejector:rejected_by ( id, full_name ),
        item_request_items (
          id,
          item_id,
          item_name,
          quantity,
          unit,
          condition,
          notes,
          item:item_id ( id, name, quantity )
        )
      `)
      .order("created_at", { ascending: false });

    if (onlyMine) q = q.eq("requester_id", user.id);
    if (status) q = q.eq("status", status);

    const { data, error } = await q;
    if (error) console.error("useRequests fetch error:", error);
    if (!error) setRequests(data || []);
    setLoading(false);
  }, [user?.id, onlyMine, status]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  const createRequest = async ({
    purpose,
    notes,
    priority,
    target_location_id,
    items,
  }) => {
    const { data: req, error } = await supabase
      .from("item_requests")
      .insert({
        requester_id: user.id,
        purpose,
        notes,
        priority: priority || "biasa",
        target_location_id,
      })
      .select()
      .single();
    if (error) throw error;

    const payload = items.map((i) => ({
      request_id: req.id,
      item_id: i.item_id || null,
      item_name: i.item_name || null,
      quantity: i.quantity,
      unit: i.unit || "unit",
      condition: i.condition || "baru",
      notes: i.notes || null,
    }));
    const { error: e2 } = await supabase
      .from("item_request_items")
      .insert(payload);
    if (e2) throw e2;

    await fetch();
    return req;
  };

  // Wakasek: teruskan ke Kepsek (pending → forwarded)
  const forwardToKepsek = async (id) => {
    const { error } = await supabase
      .from("item_requests")
      .update({
        status: "forwarded",
        forwarded_by: profile.id,
        forwarded_at: new Date().toISOString(),
      })
      .eq("id", id);
    if (error) throw error;
    await fetch();
  };

  // Kepsek: setujui → memanggil RPC approve_request
  // (mengubah status ke approved + menambahkan barang ke lokasi tujuan)
  const approve = async (id) => {
    const { error } = await supabase.rpc("approve_request", {
      p_request_id: id,
    });
    if (error) throw error;
    await fetch();
  };

  // Tolak (Wakasek saat pending, atau Kepsek saat forwarded)
  const reject = async (id, reason) => {
    const { error } = await supabase
      .from("item_requests")
      .update({
        status: "rejected",
        rejected_by: profile.id,
        rejected_at: new Date().toISOString(),
        rejection_reason: reason,
      })
      .eq("id", id);
    if (error) throw error;
    await fetch();
  };

  // Wakasek: selesaikan / barang diserahkan (approved → completed)
  // Tidak dipakai lagi untuk alur approve-otomatis, disimpan sebagai cadangan.
  const complete = async (id) => {
    const { error } = await supabase
      .from("item_requests")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
      })
      .eq("id", id);
    if (error) throw error;
    await fetch();
  };

  return {
    requests,
    loading,
    fetch,
    createRequest,
    forwardToKepsek,
    approve,
    reject,
    complete,
  };
}