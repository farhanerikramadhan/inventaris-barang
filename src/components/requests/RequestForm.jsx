import { useEffect, useState, useMemo } from "react";
import { supabase } from "../../lib/supabase";
import {
  X, Plus, Trash2, Lightbulb, Package, MapPin,
  ListPlus, AlertCircle, CheckCircle2, Loader2, Sparkles,
  Pencil, PackagePlus, Lock
} from "lucide-react";

const PRIORITAS = [
  { value: "biasa",    label: "Biasa" },
  { value: "mendesak", label: "Mendesak" },
];

const NEW_ITEM = "__NEW__";

/**
 * RequestForm
 * Props:
 *  - onClose()
 *  - onSubmit({ purpose, notes, priority, target_location_id, items })
 *  - prefill:
 *      { target_location_id?, purpose?,
 *        items?: [{ item_name, quantity }],   // kalau ada → mode fixed-item
 *        lockItems?: boolean                  // sembunyikan pilih barang (barang sudah fixed)
 *      }
 *
 * Mode:
 *  - lockedItems=true + items ada → barang fixed (dari halaman Produk: klik "Ajukan Penambahan")
 *  - items kosong → mode bebas (bisa pilih nama unik / +Barang baru)
 */
export default function RequestForm({
  onClose,
  onSubmit,
  prefill = null,
}) {
  const [items, setItems] = useState([]);
  const [locations, setLocations] = useState([]);
  const [purpose, setPurpose] = useState(prefill?.purpose || "");
  const [notes, setNotes] = useState("");
  const [priority, setPriority] = useState("biasa");
  const [targetLocation, setTargetLocation] = useState(prefill?.target_location_id || "");
  const [rows, setRows] = useState(
    prefill?.items?.length
      ? prefill.items.map((it) => ({
          mode: "existing",
          item_name: it.item_name || "",
          custom_name: "",
          quantity: it.quantity || 1,
          notes: it.notes || "",
        }))
      : [{ mode: "existing", item_name: "", custom_name: "", quantity: 1, notes: "" }]
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);

  const lockedItems = Boolean(prefill?.items?.length && prefill?.lockItems);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 30);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    supabase.from("items").select("id, name, quantity").order("name")
      .then(({ data }) => setItems(data || []));
    supabase.from("locations").select("id, name").order("name")
      .then(({ data }) => setLocations(data || []));
  }, []);

  const uniqueNames = useMemo(() => {
    const seen = new Set();
    const out = [];
    for (const it of items) {
      if (it.name && !seen.has(it.name)) {
        seen.add(it.name);
        out.push(it.name);
      }
    }
    return out.sort((a, b) => a.localeCompare(b));
  }, [items]);

  const totalStockFor = (name) =>
    items.filter((it) => it.name === name).reduce((s, it) => s + (it.quantity || 0), 0);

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

  const addRow = () =>
    setRows([
      ...rows,
      { mode: "existing", item_name: "", custom_name: "", quantity: 1, notes: "" },
    ]);
  const removeRow = (i) => setRows(rows.filter((_, idx) => idx !== i));
  const updateRow = (i, key, val) => {
    const copy = [...rows];
    copy[i][key] = val;
    if (key === "mode") {
      copy[i].item_name = "";
      copy[i].custom_name = "";
    }
    setRows(copy);
  };
  const handleSelectChange = (i, val) => {
    if (val === NEW_ITEM) return updateRow(i, "mode", "new");
    const copy = [...rows];
    copy[i].mode = "existing";
    copy[i].item_name = val;
    copy[i].custom_name = "";
    setRows(copy);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!purpose.trim()) return setError("Keperluan wajib diisi.");
    if (!targetLocation) return setError("Kelas tujuan wajib dipilih.");

    const valid = rows
      .map((r) => {
        const name = r.mode === "new" ? r.custom_name.trim() : r.item_name.trim();
        return { ...r, _name: name };
      })
      .filter((r) => r._name && r.quantity > 0);

    if (!valid.length) return setError("Isi minimal 1 barang dengan jumlah.");

    setSaving(true);
    try {
      await onSubmit({
        purpose: purpose.trim(),
        notes: notes.trim(),
        priority,
        target_location_id: targetLocation,
        items: valid.map((r) => ({
          item_id: null,
          item_name: r._name,
          quantity: Number(r.quantity) || 1,
          unit: "unit",
          condition: "baru",
          notes: r.notes.trim() || null,
        })),
      });
      onClose();
    } catch (err) {
      setError(err.message || "Gagal mengirim permintaan.");
    } finally {
      setSaving(false);
    }
  };

  const totalQty = rows.reduce((s, r) => s + (Number(r.quantity) || 0), 0);
  const filledRows = rows.filter((r) => {
    const name = r.mode === "new" ? r.custom_name.trim() : r.item_name.trim();
    return name && r.quantity > 0;
  }).length;

  return (
    <div
      className={`mc-req-overlay ${mounted ? "is-mounted" : ""}`}
      onClick={(e) => e.target === e.currentTarget && !saving && onClose?.()}
    >
      <form onSubmit={submit} className="mc-req-modal" onClick={(e) => e.stopPropagation()}>
        <RequestFormStyles />

        {/* HEADER */}
        <div className="mc-req-head">
          <div className="mc-req-head-glow" />
          <div className="mc-req-head-inner">
            <div className="mc-req-icon"><ListPlus size={20} /></div>
            <div className="mc-req-head-text">
              <div className="mc-req-eyebrow">
                <Sparkles size={11} /> {lockedItems ? "Ajukan Penambahan" : "Permintaan Barang"}
              </div>
              <h2 className="mc-req-title">
                {lockedItems ? "Ajukan Penambahan Barang" : "Ajukan Permintaan Barang"}
              </h2>
              <p className="mc-req-sub">
                {lockedItems
                  ? "Barang akan ditambahkan ke kelas setelah disetujui Kepsek."
                  : "Pilih barang atau ajukan barang baru untuk ditambahkan ke kelas."}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="mc-req-close"
              aria-label="Tutup"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* BODY */}
        <div className="mc-req-body">
          {error && (
            <div className="mc-req-error">
              <AlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}

          <div className="mc-req-field">
            <label className="mc-req-label">
              Keperluan <span className="mc-req-required">*</span>
            </label>
            <input
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="mc-req-input"
              placeholder="Contoh: Penambahan kursi kelas 10-1 untuk kegiatan belajar"
              required
            />
          </div>

          <div className="mc-req-grid-2">
            <div className="mc-req-field">
              <label className="mc-req-label">
                <MapPin size={12} /> Kelas Tujuan <span className="mc-req-required">*</span>
              </label>
              <div className="mc-req-select-wrap">
                <select
                  value={targetLocation}
                  onChange={(e) => setTargetLocation(e.target.value)}
                  className="mc-req-select"
                  required
                >
                  <option value="">-- Pilih kelas/ruang --</option>
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </select>
                <span className="mc-req-select-arrow">▾</span>
              </div>
            </div>
            <div className="mc-req-field">
              <label className="mc-req-label">Prioritas</label>
              <div className="mc-req-priority-row">
                {PRIORITAS.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setPriority(p.value)}
                    className={`mc-req-priority ${priority === p.value ? "is-active" : ""} ${p.value === "mendesak" ? "is-urgent" : ""}`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mc-req-items-section">
            <div className="mc-req-items-head">
              <div className="mc-req-items-title">
                <Package size={14} /> Barang yang diminta
                <span className="mc-req-count">{filledRows} barang</span>
              </div>
              {!lockedItems && (
                <button type="button" onClick={addRow} className="mc-req-add-btn">
                  <Plus size={13} /> Tambah Baris
                </button>
              )}
              {lockedItems && (
                <span className="mc-req-locked-badge">
                  <Lock size={11} /> Barang sudah dipilih
                </span>
              )}
            </div>

            <div className="mc-req-items-list">
              {rows.map((row, i) => (
                <div key={i} className="mc-req-item-card">
                  <div className="mc-req-item-card-head">
                    <span className="mc-req-item-num">
                      {row.mode === "new" ? <><PackagePlus size={11} /> Barang Baru</> : <>Barang #{i + 1}</>}
                    </span>
                    {!lockedItems && rows.length > 1 && (
                      <button type="button" onClick={() => removeRow(i)} className="mc-req-remove-btn">
                        <Trash2 size={12} /> Hapus
                      </button>
                    )}
                  </div>

                  <div className="mc-req-item-grid">
                    <div className="mc-req-field mc-req-span-2">
                      <label className="mc-req-sub-label">
                        {row.mode === "new" ? "Nama barang baru" : "Nama barang"}
                        <span className="mc-req-required"> *</span>
                      </label>

                      {lockedItems ? (
                        <div className="mc-req-locked-value">
                          <Package size={14} /> {row.item_name}
                        </div>
                      ) : row.mode === "new" ? (
                        <div className="mc-req-new-item-row">
                          <input
                            value={row.custom_name}
                            onChange={(e) => updateRow(i, "custom_name", e.target.value)}
                            className="mc-req-input"
                            placeholder="Contoh: Kursi Lipat, Proyektor, Meja Guru"
                            required
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => updateRow(i, "mode", "existing")}
                            className="mc-req-cancel-new"
                            title="Batal"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <div className="mc-req-select-wrap">
                          <select
                            value={row.item_name}
                            onChange={(e) => handleSelectChange(i, e.target.value)}
                            className="mc-req-select"
                            required
                          >
                            <option value="">-- Pilih nama barang --</option>
                            {uniqueNames.map((name) => (
                              <option key={name} value={name}>{name}</option>
                            ))}
                            <option value={NEW_ITEM}>+ Barang baru (tulis manual)</option>
                          </select>
                          <span className="mc-req-select-arrow">▾</span>
                        </div>
                      )}

                      {!lockedItems && row.mode === "existing" && row.item_name && (
                        <div className="mc-req-stock-info">
                          Total stok saat ini: <strong>{totalStockFor(row.item_name)}</strong> unit
                        </div>
                      )}
                      {!lockedItems && row.mode === "new" && (
                        <div className="mc-req-new-item-hint">
                          <Pencil size={11} /> Barang baru akan dibuat otomatis saat disetujui.
                        </div>
                      )}
                    </div>

                    <div className="mc-req-field">
                      <label className="mc-req-sub-label">Jumlah</label>
                      <input
                        type="number"
                        min="1"
                        value={row.quantity}
                        onChange={(e) => updateRow(i, "quantity", Number(e.target.value))}
                        className="mc-req-input"
                      />
                    </div>

                    <div className="mc-req-field mc-req-span-3">
                      <label className="mc-req-sub-label">Catatan barang (opsional)</label>
                      <input
                        value={row.notes}
                        onChange={(e) => updateRow(i, "notes", e.target.value)}
                        className="mc-req-input"
                        placeholder="Contoh: warna kayu, ukuran standar, dll."
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mc-req-field">
            <label className="mc-req-label">Catatan tambahan (opsional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mc-req-textarea"
              rows={2}
              placeholder="Contoh: dibutuhkan paling lambat awal semester..."
            />
          </div>

          <div className="mc-req-info">
            <Lightbulb size={14} />
            <span>
              Permintaan akan diverifikasi <strong>Wakasek</strong>, lalu disetujui <strong>Kepala Sekolah</strong>.
              Setelah disetujui, <strong>stok barang otomatis ditambahkan ke kelas tujuan</strong>.
            </span>
          </div>
        </div>

        <div className="mc-req-footer">
          <div className="mc-req-summary">
            <CheckCircle2 size={13} />
            <span>
              <strong>{filledRows}</strong> barang • total <strong>{totalQty}</strong> unit
              {targetLocation && (
                <> • ke <strong>{locations.find((l) => l.id === targetLocation)?.name}</strong></>
              )}
            </span>
          </div>
          <div className="mc-req-actions">
            <button type="button" onClick={onClose} disabled={saving} className="mc-req-btn-ghost">
              Batal
            </button>
            <button type="submit" disabled={saving} className="mc-req-btn-primary">
              {saving ? (
                <><Loader2 size={14} className="mc-req-spin" /> Mengirim...</>
              ) : (
                <>Kirim Permintaan</>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function RequestFormStyles() {
  return (
    <style>{`
      .mc-req-overlay {
        position: fixed; inset: 0;
        background: rgba(15, 23, 42, 0.55);
        backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center;
        z-index: 1000; padding: 1rem;
        opacity: 0; transition: opacity 0.25s ease;
      }
      .mc-req-overlay.is-mounted { opacity: 1; }

      .mc-req-modal {
        background: var(--surface, #ffffff);
        border: 1px solid var(--border, #e5e7eb);
        border-radius: 20px;
        width: 100%; max-width: 760px; max-height: 92vh;
        display: flex; flex-direction: column;
        box-shadow: 0 30px 60px -20px rgba(0, 0, 0, 0.4);
        transform: translateY(20px) scale(0.98);
        opacity: 0;
        transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.25s ease;
        overflow: hidden;
      }
      .mc-req-overlay.is-mounted .mc-req-modal {
        transform: translateY(0) scale(1);
        opacity: 1;
      }

      .mc-req-head {
        position: relative;
        background: linear-gradient(135deg, #16213E 0%, #0F172A 55%, #7F1D1D 100%);
        color: white; padding: 1.5rem 1.75rem; overflow: hidden;
      }
      .mc-req-head-glow {
        position: absolute; top: -80px; right: -60px;
        width: 220px; height: 220px;
        background: radial-gradient(circle, rgba(212, 175, 55, 0.35) 0%, transparent 70%);
        filter: blur(30px); pointer-events: none;
      }
      .mc-req-head-inner {
        position: relative;
        display: flex; align-items: flex-start; gap: 1rem;
      }
      .mc-req-icon {
        width: 46px; height: 46px; border-radius: 12px;
        background: linear-gradient(135deg, var(--gold, #D4AF37) 0%, var(--maroon-light, #B91C1C) 100%);
        display: flex; align-items: center; justify-content: center;
        color: #fff; flex-shrink: 0;
        box-shadow: 0 6px 20px -4px rgba(212, 175, 55, 0.5);
      }
      .mc-req-head-text { flex: 1; min-width: 0; }
      .mc-req-eyebrow {
        display: inline-flex; align-items: center; gap: 0.35rem;
        font-size: 0.65rem; font-weight: 800;
        letter-spacing: 0.08em; text-transform: uppercase;
        color: #FDE68A; margin-bottom: 0.4rem;
      }
      .mc-req-title {
        font-family: 'Playfair Display', Georgia, serif;
        font-size: 1.5rem; font-weight: 800;
        letter-spacing: -0.02em; line-height: 1.15;
        color: #fff; margin: 0 0 0.25rem 0;
      }
      .mc-req-sub {
        font-size: 0.8rem; color: rgba(255, 255, 255, 0.7);
        line-height: 1.5; margin: 0;
      }
      .mc-req-close {
        width: 34px; height: 34px; border-radius: 9px;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.15);
        color: rgba(255, 255, 255, 0.85);
        display: flex; align-items: center; justify-content: center;
        cursor: pointer; transition: all 0.2s; flex-shrink: 0;
      }
      .mc-req-close:hover:not(:disabled) { background: rgba(255, 255, 255, 0.2); color: #fff; }
      .mc-req-close:disabled { opacity: 0.5; cursor: not-allowed; }

      .mc-req-body {
        padding: 1.5rem 1.75rem; overflow-y: auto;
        display: flex; flex-direction: column; gap: 1rem;
        background: var(--surface, #fff);
      }
      .mc-req-body::-webkit-scrollbar { width: 6px; }
      .mc-req-body::-webkit-scrollbar-thumb { background: var(--border, #e5e7eb); border-radius: 3px; }

      .mc-req-error {
        display: flex; align-items: flex-start; gap: 0.5rem;
        background: rgba(239, 68, 68, 0.08);
        border: 1px solid rgba(239, 68, 68, 0.3);
        color: #DC2626; padding: 0.65rem 0.85rem;
        border-radius: 10px; font-size: 0.8rem; font-weight: 500;
      }
      .mc-req-error svg { flex-shrink: 0; margin-top: 1px; }

      .mc-req-field { display: flex; flex-direction: column; }
      .mc-req-label {
        display: flex; align-items: center; gap: 0.35rem;
        font-size: 0.78rem; font-weight: 700;
        color: var(--text-main, #111827); margin-bottom: 0.45rem;
      }
      .mc-req-required { color: #DC2626; }
      .mc-req-sub-label {
        font-size: 0.7rem; font-weight: 600;
        color: var(--text-muted, #6b7280);
        margin-bottom: 0.35rem; display: block;
      }
      .mc-req-stock-info {
        font-size: 0.7rem; color: var(--text-muted, #6b7280);
        margin-top: 0.35rem;
      }
      .mc-req-stock-info strong { color: var(--gold, #D4AF37); }

      .mc-req-new-item-hint {
        display: inline-flex; align-items: center; gap: 0.3rem;
        font-size: 0.68rem; color: var(--gold, #D4AF37);
        margin-top: 0.35rem; font-weight: 600;
      }
      .mc-req-new-item-row { display: flex; gap: 0.4rem; align-items: center; }
      .mc-req-new-item-row .mc-req-input { flex: 1; }
      .mc-req-cancel-new {
        width: 32px; height: 32px; border-radius: 8px;
        border: 1px solid var(--border, #e5e7eb);
        background: var(--surface, #fff);
        color: var(--text-muted, #6b7280);
        display: inline-flex; align-items: center; justify-content: center;
        cursor: pointer; flex-shrink: 0; transition: all 0.2s;
      }
      .mc-req-cancel-new:hover {
        border-color: #EF4444; color: #EF4444; background: rgba(239, 68, 68, 0.06);
      }

      .mc-req-input, .mc-req-textarea, .mc-req-select {
        width: 100%;
        background: var(--background, #f9fafb);
        border: 1.5px solid var(--border, #e5e7eb);
        border-radius: 10px;
        color: var(--text-main, #111827);
        padding: 0.6rem 0.8rem;
        font-size: 0.86rem; font-family: inherit;
        transition: all 0.2s;
      }
      .mc-req-input:focus, .mc-req-textarea:focus, .mc-req-select:focus {
        outline: none;
        border-color: var(--gold, #D4AF37);
        background: var(--surface, #fff);
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--gold, #D4AF37) 18%, transparent);
      }
      .mc-req-input::placeholder, .mc-req-textarea::placeholder {
        color: var(--text-muted, #6b7280); opacity: 0.7;
      }

      .mc-req-select-wrap { position: relative; }
      .mc-req-select { appearance: none; padding-right: 2rem; cursor: pointer; }
      .mc-req-select-arrow {
        position: absolute; right: 0.75rem; top: 50%;
        transform: translateY(-50%); pointer-events: none;
        color: var(--text-muted, #6b7280); font-size: 0.85rem;
      }

      .mc-req-grid-2 {
        display: grid; grid-template-columns: 1fr 1fr; gap: 0.85rem;
      }
      @media (max-width: 640px) {
        .mc-req-grid-2 { grid-template-columns: 1fr; }
      }

      .mc-req-priority-row { display: flex; gap: 0.5rem; }
      .mc-req-priority {
        flex: 1; padding: 0.6rem 0.8rem;
        border-radius: 10px;
        border: 1.5px solid var(--border, #e5e7eb);
        background: var(--background, #f9fafb);
        color: var(--text-muted, #6b7280);
        font-size: 0.82rem; font-weight: 700;
        cursor: pointer; transition: all 0.2s; font-family: inherit;
      }
      .mc-req-priority:hover {
        border-color: color-mix(in srgb, var(--gold, #D4AF37) 50%, var(--border, #e5e7eb));
      }
      .mc-req-priority.is-active {
        background: linear-gradient(135deg, var(--gold, #D4AF37) 0%, var(--maroon-light, #B91C1C) 100%);
        border-color: transparent; color: #fff;
        box-shadow: 0 4px 12px -2px rgba(212, 175, 55, 0.45);
      }
      .mc-req-priority.is-active.is-urgent {
        background: linear-gradient(135deg, #EF4444 0%, #B91C1C 100%);
        box-shadow: 0 4px 12px -2px rgba(239, 68, 68, 0.5);
      }

      .mc-req-items-section {
        background: var(--background, #f9fafb);
        border: 1px solid var(--border, #e5e7eb);
        border-radius: 14px; padding: 0.9rem;
      }
      .mc-req-items-head {
        display: flex; align-items: center; justify-content: space-between;
        gap: 0.5rem; margin-bottom: 0.75rem;
      }
      .mc-req-items-title {
        display: flex; align-items: center; gap: 0.4rem;
        font-size: 0.82rem; font-weight: 700;
        color: var(--text-main, #111827);
      }
      .mc-req-count {
        font-size: 0.68rem; font-weight: 700;
        background: var(--gold-soft, rgba(212,175,55,0.12));
        color: var(--gold, #D4AF37);
        padding: 0.15rem 0.55rem; border-radius: 999px; margin-left: 0.25rem;
      }
      .mc-req-add-btn {
        display: inline-flex; align-items: center; gap: 0.3rem;
        padding: 0.4rem 0.75rem; border-radius: 8px;
        background: var(--surface, #fff);
        border: 1px solid var(--border, #e5e7eb);
        color: var(--gold, #D4AF37);
        font-size: 0.75rem; font-weight: 700;
        cursor: pointer; transition: all 0.2s; font-family: inherit;
      }
      .mc-req-add-btn:hover {
        background: var(--gold-soft, rgba(212,175,55,0.12));
        border-color: var(--gold, #D4AF37);
      }
      .mc-req-locked-badge {
        display: inline-flex; align-items: center; gap: 0.3rem;
        font-size: 0.68rem; font-weight: 700;
        color: var(--gold, #D4AF37);
        background: var(--gold-soft, rgba(212,175,55,0.12));
        border: 1px solid color-mix(in srgb, var(--gold, #D4AF37) 30%, transparent);
        padding: 0.25rem 0.6rem; border-radius: 999px;
      }

      .mc-req-items-list { display: flex; flex-direction: column; gap: 0.75rem; }
      .mc-req-item-card {
        background: var(--surface, #fff);
        border: 1px solid var(--border, #e5e7eb);
        border-radius: 12px; padding: 0.85rem 0.9rem;
        display: flex; flex-direction: column; gap: 0.65rem;
        transition: border-color 0.2s, box-shadow 0.2s;
      }
      .mc-req-item-card:hover {
        border-color: color-mix(in srgb, var(--gold, #D4AF37) 40%, var(--border, #e5e7eb));
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
      }
      .mc-req-item-card-head {
        display: flex; justify-content: space-between; align-items: center;
      }
      .mc-req-item-num {
        display: inline-flex; align-items: center; gap: 0.3rem;
        font-size: 0.7rem; font-weight: 800;
        letter-spacing: 0.05em; text-transform: uppercase;
        color: var(--text-muted, #6b7280);
      }
      .mc-req-remove-btn {
        display: inline-flex; align-items: center; gap: 0.25rem;
        background: transparent; border: none;
        color: #DC2626; font-size: 0.72rem; font-weight: 600;
        cursor: pointer; padding: 0.25rem 0.4rem;
        border-radius: 6px; transition: background 0.2s; font-family: inherit;
      }
      .mc-req-remove-btn:hover { background: rgba(239, 68, 68, 0.08); }

      .mc-req-locked-value {
        display: flex; align-items: center; gap: 0.5rem;
        padding: 0.65rem 0.85rem;
        background: var(--gold-soft, rgba(212,175,55,0.12));
        border: 1px solid color-mix(in srgb, var(--gold, #D4AF37) 30%, transparent);
        border-radius: 10px;
        font-size: 0.9rem; font-weight: 700;
        color: var(--text-main, #111827);
      }
      .mc-req-locked-value svg { color: var(--gold, #D4AF37); flex-shrink: 0; }

      .mc-req-item-grid {
        display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.6rem;
      }
      .mc-req-span-2 { grid-column: span 2; }
      .mc-req-span-3 { grid-column: span 3; }
      @media (max-width: 640px) {
        .mc-req-item-grid { grid-template-columns: 1fr 1fr; }
        .mc-req-span-2 { grid-column: span 2; }
        .mc-req-span-3 { grid-column: span 2; }
      }

      .mc-req-info {
        display: flex; align-items: flex-start; gap: 0.5rem;
        background: var(--gold-soft, rgba(212,175,55,0.12));
        border: 1px solid color-mix(in srgb, var(--gold, #D4AF37) 30%, transparent);
        border-radius: 10px; padding: 0.7rem 0.85rem;
        font-size: 0.75rem; color: var(--text-muted, #6b7280);
        line-height: 1.55;
      }
      .mc-req-info svg { color: var(--gold, #D4AF37); flex-shrink: 0; margin-top: 1px; }
      .mc-req-info strong { color: var(--text-main, #111827); font-weight: 700; }

      .mc-req-footer {
        display: flex; align-items: center; justify-content: space-between;
        gap: 1rem; padding: 1rem 1.75rem;
        border-top: 1px solid var(--border, #e5e7eb);
        background: var(--background, #f9fafb);
        flex-wrap: wrap;
      }
      .mc-req-summary {
        display: inline-flex; align-items: center; gap: 0.4rem;
        font-size: 0.78rem; color: var(--text-muted, #6b7280);
      }
      .mc-req-summary svg { color: #10B981; flex-shrink: 0; }
      .mc-req-summary strong { color: var(--text-main, #111827); font-weight: 700; }

      .mc-req-actions { display: flex; gap: 0.5rem; margin-left: auto; }
      .mc-req-btn-ghost {
        padding: 0.6rem 1rem; border-radius: 10px;
        background: transparent;
        border: 1.5px solid var(--border, #e5e7eb);
        color: var(--text-main, #111827);
        font-size: 0.82rem; font-weight: 700;
        cursor: pointer; transition: all 0.2s; font-family: inherit;
      }
      .mc-req-btn-ghost:hover:not(:disabled) {
        border-color: var(--gold, #D4AF37); color: var(--gold, #D4AF37);
        background: var(--gold-soft, rgba(212,175,55,0.12));
      }
      .mc-req-btn-ghost:disabled { opacity: 0.5; cursor: not-allowed; }

      .mc-req-btn-primary {
        display: inline-flex; align-items: center; gap: 0.4rem;
        padding: 0.6rem 1.15rem; border-radius: 10px;
        background: linear-gradient(135deg, var(--gold, #D4AF37) 0%, var(--maroon-light, #B91C1C) 100%);
        border: none; color: #fff;
        font-size: 0.82rem; font-weight: 700;
        cursor: pointer; transition: all 0.2s; font-family: inherit;
        box-shadow: 0 6px 18px -6px rgba(212, 175, 55, 0.6);
      }
      .mc-req-btn-primary:hover:not(:disabled) {
        transform: translateY(-1px);
        box-shadow: 0 10px 24px -6px rgba(212, 175, 55, 0.7);
        filter: brightness(1.05);
      }
      .mc-req-btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }

      .mc-req-spin { animation: mc-spin 0.9s linear infinite; }
      @keyframes mc-spin { to { transform: rotate(360deg); } }

      @media (max-width: 640px) {
        .mc-req-head { padding: 1.15rem 1.25rem; }
        .mc-req-title { font-size: 1.25rem; }
        .mc-req-body { padding: 1.15rem 1.25rem; }
        .mc-req-footer { padding: 0.85rem 1.25rem; }
        .mc-req-summary { display: none; }
        .mc-req-actions { width: 100%; }
        .mc-req-btn-ghost, .mc-req-btn-primary { flex: 1; justify-content: center; }
      }
    `}</style>
  );
}