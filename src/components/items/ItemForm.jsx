import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";
import { logActivity } from "../../utils/logActivity";
import {
  X, Package, Tag, MapPin, Hash, AlertCircle,
  CheckCircle2, Loader2, Box, Plus, Minus, Info
} from "lucide-react";
import { useAuthStore, ROLES } from "../../stores/authStore";

export default function ItemForm({ item, onClose, onSaved }) {
  const { hasRole } = useAuthStore();
  const canAdjustQty = hasRole(ROLES.DEVELOPER, ROLES.WAKASEK);

  const [name, setName] = useState(item?.name || "");
  const [categoryId, setCategoryId] = useState(item?.category_id || "");
  const [locationId, setLocationId] = useState(item?.location_id || "");
  const [notes, setNotes] = useState(item?.notes || "");
  const [quantity, setQuantity] = useState(item?.quantity || 0);
  const [qtyNotes, setQtyNotes] = useState("");

  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 30);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    (async () => {
      const [cats, locs] = await Promise.all([
        supabase.from("categories").select("id, name").order("name"),
        supabase.from("locations").select("id, name").order("name"),
      ]);
      setCategories(cats.data || []);
      setLocations(locs.data || []);
    })();
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape" && !saving) onClose?.();
    };
    window.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [saving, onClose]);

  const oldQty = item?.quantity || 0;
  const diff = quantity - oldQty;
  const willAdjustQty = canAdjustQty && item?.id && diff !== 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Nama barang wajib diisi.");

    setSaving(true);
    try {
      if (item?.id) {
        // ── UPDATE barang existing ──
        const { error: updErr } = await supabase
          .from("items")
          .update({
            name: name.trim(),
            category_id: categoryId || null,
            location_id: locationId || null,
            notes: notes.trim() || null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", item.id);
        if (updErr) throw updErr;

        await logActivity({
          action: "update_item",
          entity: "items",
          entityId: item.id,
          detail: { name: name.trim() },
        });

        // ── Sesuaikan quantity (khusus wakasek/developer) ──
        if (canAdjustQty && diff !== 0) {
          const { error: rpcErr } = await supabase.rpc("adjust_item_quantity", {
            p_item_id: item.id,
            p_new_quantity: quantity,
            p_location_id: locationId || item.location_id,
            p_notes: qtyNotes.trim() || null,
          });
          if (rpcErr) throw rpcErr;
        }
      } else {
        // ── CREATE barang baru ──
        const { data: newItem, error: insErr } = await supabase
          .from("items")
          .insert({
            name: name.trim(),
            category_id: categoryId || null,
            location_id: locationId || null,
            notes: notes.trim() || null,
            quantity: 0,
          })
          .select()
          .single();
        if (insErr) throw insErr;

        await logActivity({
          action: "create_item",
          entity: "items",
          entityId: newItem.id,
          detail: { name: name.trim() },
        });

        // Kalau ada quantity awal, sesuaikan via RPC
        if (canAdjustQty && quantity > 0) {
          const { error: rpcErr } = await supabase.rpc("adjust_item_quantity", {
            p_item_id: newItem.id,
            p_new_quantity: quantity,
            p_location_id: locationId || null,
            p_notes: qtyNotes.trim() || "Stok awal barang baru",
          });
          if (rpcErr) throw rpcErr;
        }
      }

      onSaved?.();
      onClose?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="mc-modal-backdrop"
      onClick={(e) => e.target === e.currentTarget && !saving && onClose?.()}
    >
      <form onSubmit={handleSubmit} className="mc-modal" onClick={(e) => e.stopPropagation()}>
        <ItemFormStyles />

        {/* HEADER */}
        <div className="mc-modal-head">
          <div className="mc-modal-head-glow" />
          <div className="mc-modal-head-content">
            <div className="mc-modal-icon">
              <Package size={22} />
            </div>
            <div className="mc-modal-head-text">
              <h2 className="mc-modal-title">
                {item?.id ? "Edit Barang" : "Tambah Barang Baru"}
              </h2>
              <p className="mc-modal-sub">
                <Info size={11} /> {item?.id ? "Ubah data induk barang" : "Tambah barang baru ke master"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="mc-modal-close"
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </div>

        {/* BODY */}
        <div className="mc-modal-body">
          {error && (
            <div className="mc-modal-error">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* Nama */}
          <div className="mc-field">
            <label className="mc-label">
              <Package size={13} /> Nama Barang
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Meja Siswa, Air Conditioners"
              required
              disabled={saving}
              className="mc-input"
            />
          </div>

          {/* Kategori + Lokasi */}
          <div className="mc-grid-2">
            <div className="mc-field">
              <label className="mc-label">
                <Tag size={13} /> Kategori
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                disabled={saving}
                className="mc-select"
              >
                <option value="">-- Tanpa Kategori --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="mc-field">
              <label className="mc-label">
                <MapPin size={13} /> Lokasi
              </label>
              <select
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                disabled={saving}
                className="mc-select"
              >
                <option value="">-- Tanpa Lokasi --</option>
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Quantity — khusus wakasek/developer */}
          {canAdjustQty && (
            <div className="mc-qty-section">
              <div className="mc-qty-section-head">
                <div className="mc-qty-section-title">
                  <Box size={14} /> Stok / Quantity
                </div>
                <div className="mc-qty-section-info">
                  Saat ini: <strong>{oldQty}</strong> unit
                </div>
              </div>

              <div className="mc-qty-input-row">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(0, q - 1))}
                  disabled={saving || quantity <= 0}
                  className="mc-qty-btn"
                >
                  <Minus size={16} />
                </button>
                <input
                  type="number"
                  min="0"
                  value={quantity}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || 0;
                    setQuantity(Math.max(0, val));
                  }}
                  disabled={saving}
                  className="mc-qty-input"
                />
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  disabled={saving}
                  className="mc-qty-btn"
                >
                  <Plus size={16} />
                </button>
              </div>

              {diff !== 0 && (
                <div className={`mc-qty-diff ${diff > 0 ? "add" : "remove"}`}>
                  {diff > 0 ? (
                    <><Plus size={13} /> Akan menambah <strong>{diff}</strong> unit (unit baru dibuat otomatis dengan kode buildUnitCode)</>
                  ) : (
                    <><Minus size={13} /> Akan mengurangi <strong>{Math.abs(diff)}</strong> unit (unit terbesar akan dihapus)</>
                  )}
                </div>
              )}

              {diff !== 0 && (
                <div className="mc-field">
                  <label className="mc-label">
                    Catatan penyesuaian <span className="mc-label-optional">(opsional)</span>
                  </label>
                  <input
                    value={qtyNotes}
                    onChange={(e) => setQtyNotes(e.target.value)}
                    placeholder={
                      diff > 0
                        ? "Mis. penambahan stok hasil pengadaan"
                        : "Mis. barang rusak / hilang / dipindah"
                    }
                    disabled={saving}
                    className="mc-input"
                  />
                </div>
              )}

              <div className="mc-qty-note">
                <Info size={12} />
                <span>
                  Penyesuaian stok langsung (tanpa approval) — hanya Wakasek & Developer.
                  Tercatat otomatis di <strong>item_movements</strong> dan <strong>activity_logs</strong>.
                </span>
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="mc-field">
            <label className="mc-label">
              Catatan <span className="mc-label-optional">(opsional)</span>
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan tentang barang (spesifikasi, dll.)"
              rows={2}
              maxLength={200}
              disabled={saving}
              className="mc-textarea"
            />
          </div>
        </div>

        {/* FOOTER */}
        <div className="mc-modal-footer">
          <div className="mc-modal-summary">
            <CheckCircle2 size={13} />
            <span>
              {item?.id ? "Akan menyimpan perubahan" : "Akan menambah barang baru"}
              {willAdjustQty && (
                <> • stok <strong>{diff > 0 ? "+" : ""}{diff}</strong></>
              )}
            </span>
          </div>
          <div className="mc-modal-actions">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="mc-btn-ghost"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="mc-btn-primary"
            >
              {saving ? (
                <><Loader2 size={15} className="mc-spin" /> Menyimpan...</>
              ) : (
                <><CheckCircle2 size={15} /> {item?.id ? "Simpan Perubahan" : "Simpan Barang"}</>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function ItemFormStyles() {
  return (
    <style>{`
      .mc-modal-backdrop {
        position: fixed; inset: 0;
        background: rgba(0, 0, 0, 0.5);
        backdrop-filter: blur(4px);
        display: flex; align-items: center; justify-content: center;
        z-index: 50; padding: 1rem;
        animation: backdrop-in 0.2s ease;
      }
      @keyframes backdrop-in { from { opacity: 0; } to { opacity: 1; } }

      .mc-modal {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 20px;
        box-shadow: 0 24px 48px -12px rgba(0,0,0,0.4);
        width: 100%; max-width: 520px;
        max-height: calc(100vh - 2rem);
        display: flex; flex-direction: column;
        overflow: hidden;
        animation: modal-in 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      }
      @keyframes modal-in {
        from { opacity: 0; transform: scale(0.96) translateY(8px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
      }

      .mc-modal-head {
        position: relative;
        background: linear-gradient(135deg, var(--accent) 0%, #7F1D1D 100%);
        padding: 1.1rem 1.25rem;
        color: white; overflow: hidden;
      }
      .mc-modal-head-glow {
        position: absolute; top: -50%; right: -20%;
        width: 200px; height: 200px;
        background: radial-gradient(circle, rgba(255,255,255,0.2) 0%, transparent 70%);
        filter: blur(30px); pointer-events: none;
      }
      .mc-modal-head-content {
        display: flex; align-items: center; gap: 0.75rem;
        position: relative; z-index: 1;
      }
      .mc-modal-icon {
        width: 42px; height: 42px; border-radius: 12px;
        background: rgba(255,255,255,0.2);
        border: 1px solid rgba(255,255,255,0.3);
        backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0;
      }
      .mc-modal-head-text { flex: 1; min-width: 0; }
      .mc-modal-title {
        font-size: 1.1rem; font-weight: 800;
        letter-spacing: -0.01em; margin-bottom: 0.2rem;
      }
      .mc-modal-sub {
        display: flex; align-items: center; gap: 0.3rem;
        font-size: 0.78rem; color: rgba(255,255,255,0.85);
      }
      .mc-modal-close {
        width: 32px; height: 32px; border-radius: 8px;
        background: rgba(255,255,255,0.15);
        border: 1px solid rgba(255,255,255,0.2);
        color: white;
        display: flex; align-items: center; justify-content: center;
        cursor: pointer; transition: all 0.2s;
        position: relative; z-index: 1;
      }
      .mc-modal-close:hover:not(:disabled) {
        background: rgba(255,255,255,0.25); transform: rotate(90deg);
      }
      .mc-modal-close:disabled { opacity: 0.5; cursor: not-allowed; }

      .mc-modal-body {
        padding: 1.25rem; overflow-y: auto;
        display: flex; flex-direction: column; gap: 1rem;
      }

      .mc-modal-error {
        display: flex; align-items: flex-start; gap: 0.5rem;
        background: var(--danger-soft, #FEF2F2);
        border: 1px solid var(--danger-border, #FECACA);
        color: var(--danger, #DC2626);
        padding: 0.7rem 0.85rem;
        border-radius: 10px;
        font-size: 0.82rem; font-weight: 500;
      }

      .mc-field { display: flex; flex-direction: column; }
      .mc-label {
        display: flex; align-items: center; gap: 0.35rem;
        font-size: 0.78rem; font-weight: 700;
        color: var(--text-main);
        margin-bottom: 0.5rem;
      }
      .mc-label-optional {
        font-weight: 500; color: var(--text-muted); font-size: 0.72rem;
      }
      .mc-input, .mc-select, .mc-textarea {
        width: 100%;
        background: var(--background);
        border: 1.5px solid var(--border);
        border-radius: 10px;
        color: var(--text-main);
        padding: 0.65rem 0.85rem;
        font-size: 0.86rem; font-family: inherit;
        transition: all 0.2s;
      }
      .mc-input:focus, .mc-select:focus, .mc-textarea:focus {
        outline: none;
        border-color: var(--accent);
        background: var(--surface);
        box-shadow: 0 0 0 3px var(--accent-soft);
      }
      .mc-input::placeholder, .mc-textarea::placeholder {
        color: var(--text-muted); opacity: 0.6;
      }
      .mc-input:disabled, .mc-select:disabled, .mc-textarea:disabled {
        opacity: 0.6; cursor: not-allowed;
      }
      .mc-grid-2 {
        display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;
      }
      @media (max-width: 480px) {
        .mc-grid-2 { grid-template-columns: 1fr; }
      }

      /* QTY SECTION */
      .mc-qty-section {
        background: var(--gold-soft, rgba(212,175,55,0.08));
        border: 1.5px solid color-mix(in srgb, var(--gold) 40%, transparent);
        border-radius: 12px;
        padding: 0.9rem 1rem;
        display: flex; flex-direction: column; gap: 0.75rem;
      }
      .mc-qty-section-head {
        display: flex; justify-content: space-between; align-items: center;
        gap: 0.5rem; flex-wrap: wrap;
      }
      .mc-qty-section-title {
        display: flex; align-items: center; gap: 0.4rem;
        font-size: 0.82rem; font-weight: 700;
        color: var(--text-main);
      }
      .mc-qty-section-title svg { color: var(--gold); }
      .mc-qty-section-info {
        font-size: 0.75rem;
        color: var(--text-muted);
      }
      .mc-qty-section-info strong {
        color: var(--gold);
        font-weight: 800;
        font-variant-numeric: tabular-nums;
      }

      .mc-qty-input-row {
        display: flex;
        border: 1.5px solid var(--border);
        border-radius: 12px;
        overflow: hidden;
        background: var(--surface);
        transition: border-color 0.2s, box-shadow 0.2s;
      }
      .mc-qty-input-row:focus-within {
        border-color: var(--gold);
        box-shadow: 0 0 0 3px var(--gold-soft);
      }
      .mc-qty-btn {
        width: 44px; background: transparent; border: none;
        color: var(--text-main);
        display: flex; align-items: center; justify-content: center;
        cursor: pointer; transition: all 0.2s;
        flex-shrink: 0;
      }
      .mc-qty-btn:hover:not(:disabled) {
        background: var(--gold-soft); color: var(--gold);
      }
      .mc-qty-btn:disabled { opacity: 0.3; cursor: not-allowed; }
      .mc-qty-input {
        flex: 1; border: none; background: transparent;
        text-align: center;
        font-size: 1.35rem; font-weight: 800;
        color: var(--text-main);
        font-variant-numeric: tabular-nums;
        padding: 0.55rem 0; outline: none;
        font-family: inherit;
      }
      .mc-qty-input::-webkit-outer-spin-button,
      .mc-qty-input::-webkit-inner-spin-button {
        -webkit-appearance: none; margin: 0;
      }

      .mc-qty-diff {
        display: flex; align-items: center; gap: 0.4rem;
        font-size: 0.78rem; font-weight: 600;
        padding: 0.5rem 0.75rem;
        border-radius: 8px;
      }
      .mc-qty-diff.add {
        background: rgba(16,185,129,0.1);
        color: #059669;
        border: 1px solid rgba(16,185,129,0.3);
      }
      .mc-qty-diff.remove {
        background: rgba(239,68,68,0.08);
        color: #DC2626;
        border: 1px solid rgba(239,68,68,0.3);
      }
      .mc-qty-diff strong {
        font-weight: 800;
        font-variant-numeric: tabular-nums;
      }

      .mc-qty-note {
        display: flex; align-items: flex-start; gap: 0.4rem;
        font-size: 0.72rem; color: var(--text-muted);
        line-height: 1.5;
        padding-top: 0.35rem;
        border-top: 1px dashed var(--border);
      }
      .mc-qty-note svg { flex-shrink: 0; margin-top: 2px; color: var(--gold); }
      .mc-qty-note strong { color: var(--text-main); font-weight: 700; }

      /* FOOTER */
      .mc-modal-footer {
        display: flex; align-items: center; justify-content: space-between;
        gap: 0.75rem;
        padding: 0.85rem 1.25rem;
        background: var(--background);
        border-top: 1px solid var(--border);
        flex-wrap: wrap;
      }
      .mc-modal-summary {
        display: flex; align-items: center; gap: 0.35rem;
        font-size: 0.78rem; color: var(--text-muted);
      }
      .mc-modal-summary svg { color: var(--success, #10B981); }
      .mc-modal-summary strong { color: var(--text-main); font-weight: 800; }

      .mc-modal-actions { display: flex; gap: 0.5rem; }
      .mc-btn-ghost, .mc-btn-primary {
        display: inline-flex; align-items: center; justify-content: center;
        gap: 0.4rem;
        padding: 0.55rem 1rem;
        border-radius: 9px;
        font-size: 0.82rem; font-weight: 700;
        border: 1.5px solid transparent;
        cursor: pointer; transition: all 0.2s;
        white-space: nowrap; font-family: inherit;
      }
      .mc-btn-ghost {
        background: var(--surface); color: var(--text-main);
        border-color: var(--border);
      }
      .mc-btn-ghost:hover:not(:disabled) {
        background: var(--background); border-color: var(--text-muted);
      }
      .mc-btn-primary {
        background: var(--accent); color: white;
        box-shadow: 0 4px 12px -2px rgba(185,28,28,0.3);
      }
      .mc-btn-primary:hover:not(:disabled) {
        background: var(--accent-hover);
        transform: translateY(-1px);
        box-shadow: 0 8px 20px -4px rgba(185,28,28,0.4);
      }
      .mc-btn-ghost:disabled, .mc-btn-primary:disabled {
        opacity: 0.5; cursor: not-allowed; transform: none;
      }
      .mc-spin { animation: spin 0.8s linear infinite; }
      @keyframes spin { to { transform: rotate(360deg); } }

      @media (max-width: 480px) {
        .mc-modal-footer { flex-direction: column; align-items: stretch; }
        .mc-modal-summary { justify-content: center; }
        .mc-modal-actions { justify-content: flex-end; }
      }
    `}</style>
  );
}