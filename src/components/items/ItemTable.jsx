import { Link } from "react-router-dom";
import {
  Package, MapPin, Tag, Boxes, Pencil, Trash2,
  PackagePlus, ArrowUpRight, CheckCircle2, AlertTriangle,
  Image as ImageIcon
} from "lucide-react";

function getUnitCount(item) {
  if (!item) return 0;
  if (typeof item.total_units === "number") return item.total_units;
  if (typeof item.unit_count === "number") return item.unit_count;
  if (typeof item.units_count === "number") return item.units_count;
  if (Array.isArray(item.item_units)) return item.item_units.length;
  if (Array.isArray(item.units)) return item.units.length;
  return 0;
}

function getRusakCount(item) {
  if (!item) return 0;
  const c = item.condition_summary || {};
  return (c.rusak || 0) + (c.rusak_ringan || 0) + (c.rusak_berat || 0);
}

export default function ItemTable({
  items = [],
  loading = false,
  onDeleteClick,
  onEditClick,
  onRequestClick,
  canWrite = false,
}) {
  return (
    <>
      <table className="mc-table">
        <thead>
          <tr>
            <th>Barang</th>
            <th>Kategori</th>
            <th>Lokasi</th>
            <th>Unit</th>
            <th>Kondisi</th>
            <th className="mc-col-action">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => {
            const unitCount = getUnitCount(item);
            const rusakCount = getRusakCount(item);
            const isGood = rusakCount === 0;

            return (
              <tr
                key={item.id || idx}
                className={loading ? "is-loading" : ""}
                style={{ animationDelay: `${idx * 0.03}s` }}
              >
                {/* NAMA BARANG */}
                <td>
                  <div className="mc-item-cell">
                    <Link
                      to={`/items/${item.id}`}
                      className="mc-item-cell-link"
                    >
                      <span className="mc-item-thumb">
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.name}
                            loading="lazy"
                          />
                        ) : (
                          <Package size={18} />
                        )}
                      </span>
                      <div className="mc-item-info">
                        <p className="mc-item-name" title={item.name}>
                          {item.name || "(Tanpa Nama)"}
                        </p>
                        <p className="mc-item-id">
                          #{item.id?.slice(0, 8)}
                        </p>
                      </div>
                    </Link>
                  </div>
                </td>

                {/* KATEGORI */}
                <td>
                  <span className="mc-item-chip">
                    <Tag size={11} />
                    {item.category?.name || "—"}
                  </span>
                </td>

                {/* LOKASI */}
                <td>
                  <span className="mc-item-chip">
                    <MapPin size={11} />
                    {item.location?.name || "—"}
                  </span>
                </td>

                {/* UNIT */}
                <td>
                  <span className="mc-item-units">
                    <Boxes size={12} />
                    <strong>{unitCount}</strong>
                    <span>unit</span>
                  </span>
                </td>

                {/* KONDISI */}
                <td>
                  {unitCount === 0 ? (
                    <span className="mc-item-cond neutral">—</span>
                  ) : isGood ? (
                    <span className="mc-item-cond good">
                      <CheckCircle2 size={12} /> Baik
                    </span>
                  ) : (
                    <span className="mc-item-cond warn">
                      <AlertTriangle size={12} /> {rusakCount} rusak
                    </span>
                  )}
                </td>

                {/* AKSI */}
                <td>
                  <div className="mc-item-actions">
                    <Link
                      to={`/items/${item.id}`}
                      className="mc-icon-btn"
                      title="Lihat Detail"
                    >
                      <ArrowUpRight size={14} />
                    </Link>

                    {/* Tombol Ajukan Penambahan — untuk semua role login */}
                    {onRequestClick && (
                      <button
                        type="button"
                        onClick={() => onRequestClick(item)}
                        className="mc-icon-btn is-primary"
                        title="Ajukan Penambahan"
                      >
                        <PackagePlus size={14} />
                      </button>
                    )}

                    {canWrite && onEditClick && (
                      <button
                        type="button"
                        onClick={() => onEditClick(item)}
                        className="mc-icon-btn"
                        title="Edit Barang"
                      >
                        <Pencil size={14} />
                      </button>
                    )}

                    {canWrite && onDeleteClick && (
                      <button
                        type="button"
                        onClick={() => onDeleteClick(item)}
                        className="mc-icon-btn is-danger"
                        title="Hapus Barang"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <ItemTableStyles />
    </>
  );
}

/* ============================================================
   Styles
============================================================ */
function ItemTableStyles() {
  return (
    <style>{`
      .mc-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.86rem;
        background: var(--surface, #fff);
      }
      .mc-table thead th {
        padding: 0.85rem 1.25rem;
        text-align: left;
        font-size: 0.7rem;
        font-weight: 700;
        color: var(--text-muted, #6b7280);
        text-transform: uppercase;
        letter-spacing: 0.06em;
        white-space: nowrap;
      }
      .mc-table thead th.mc-col-action {
        text-align: right;
      }
      .mc-table tbody tr {
        border-bottom: 1px solid var(--border, #e5e7eb);
        transition: background 0.15s ease;
        animation: mc-row-in 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .mc-table tbody tr:last-child { border-bottom: none; }
      .mc-table tbody tr:hover {
        background: var(--gold-soft, rgba(212,175,55,0.08));
      }
      .mc-table tbody tr.is-loading {
        opacity: 0.5; pointer-events: none;
      }
      @keyframes mc-row-in {
        from { opacity: 0; transform: translateY(4px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .mc-table tbody td {
        padding: 0.85rem 1.25rem;
        vertical-align: middle;
      }

      /* === Nama barang === */
      .mc-item-cell { min-width: 220px; }
      .mc-item-cell-link {
        display: flex; align-items: center; gap: 0.75rem;
        text-decoration: none; color: inherit;
      }
      .mc-item-thumb {
        width: 42px; height: 42px;
        border-radius: 10px;
        background: var(--gold-soft, rgba(212,175,55,0.12));
        border: 1px solid color-mix(in srgb, var(--gold, #D4AF37) 30%, transparent);
        color: var(--gold, #D4AF37);
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0;
        overflow: hidden;
        transition: transform 0.25s cubic-bezier(0.34,1.56,0.64,1);
      }
      .mc-item-thumb img {
        width: 100%; height: 100%; object-fit: cover;
      }
      .mc-item-cell-link:hover .mc-item-thumb {
        transform: scale(1.08) rotate(-4deg);
      }
      .mc-item-info { min-width: 0; }
      .mc-item-name {
        font-weight: 700;
        font-size: 0.9rem;
        color: var(--text-main, #111827);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        margin: 0 0 2px 0;
      }
      .mc-item-id {
        font-size: 0.68rem;
        color: var(--text-muted, #6b7280);
        font-family: 'JetBrains Mono', 'Courier New', monospace;
        margin: 0;
      }

      /* === Chip kategori/lokasi === */
      .mc-item-chip {
        display: inline-flex; align-items: center; gap: 0.35rem;
        padding: 0.25rem 0.6rem;
        font-size: 0.72rem;
        font-weight: 600;
        color: var(--text-muted, #6b7280);
        background: var(--background, #f9fafb);
        border: 1px solid var(--border, #e5e7eb);
        border-radius: 7px;
        white-space: nowrap;
      }
      .mc-item-chip svg { color: var(--gold, #D4AF37); flex-shrink: 0; }

      /* === Unit count === */
      .mc-item-units {
        display: inline-flex; align-items: baseline; gap: 0.3rem;
        padding: 0.25rem 0.6rem;
        background: var(--gold-soft, rgba(212,175,55,0.12));
        border: 1px solid color-mix(in srgb, var(--gold, #D4AF37) 30%, transparent);
        border-radius: 7px;
        color: var(--gold, #D4AF37);
        font-size: 0.72rem;
        font-weight: 600;
      }
      .mc-item-units strong {
        font-size: 0.85rem;
        font-weight: 800;
        color: var(--text-main, #111827);
        font-variant-numeric: tabular-nums;
      }
      .mc-item-units span { color: var(--text-muted, #6b7280); font-size: 0.65rem; }

      /* === Kondisi === */
      .mc-item-cond {
        display: inline-flex; align-items: center; gap: 0.3rem;
        padding: 0.25rem 0.65rem;
        font-size: 0.72rem;
        font-weight: 700;
        border-radius: 999px;
        border: 1px solid;
        white-space: nowrap;
      }
      .mc-item-cond.good {
        background: rgba(16, 185, 129, 0.1);
        color: #059669;
        border-color: rgba(16, 185, 129, 0.3);
      }
      .mc-item-cond.warn {
        background: rgba(245, 158, 11, 0.12);
        color: #D97706;
        border-color: rgba(245, 158, 11, 0.3);
      }
      .mc-item-cond.neutral {
        background: var(--background, #f9fafb);
        color: var(--text-muted, #6b7280);
        border-color: var(--border, #e5e7eb);
      }

      /* === Aksi === */
      .mc-item-actions {
        display: flex; gap: 0.35rem;
        justify-content: flex-end;
      }
      .mc-icon-btn {
        width: 32px; height: 32px;
        border-radius: 8px;
        background: var(--background, #f9fafb);
        border: 1px solid var(--border, #e5e7eb);
        color: var(--text-muted, #6b7280);
        display: inline-flex; align-items: center; justify-content: center;
        text-decoration: none;
        cursor: pointer;
        transition: all 0.2s cubic-bezier(0.34,1.56,0.64,1);
        font-family: inherit;
        padding: 0;
      }
      .mc-icon-btn:hover {
        transform: translateY(-2px);
        border-color: var(--gold, #D4AF37);
        color: var(--gold, #D4AF37);
        background: var(--gold-soft, rgba(212,175,55,0.12));
      }
      .mc-icon-btn.is-primary {
        background: var(--gold-soft, rgba(212,175,55,0.12));
        border-color: color-mix(in srgb, var(--gold, #D4AF37) 30%, transparent);
        color: var(--gold, #D4AF37);
      }
      .mc-icon-btn.is-primary:hover {
        background: linear-gradient(135deg, var(--gold, #D4AF37) 0%, var(--maroon-light, #B91C1C) 100%);
        color: #fff;
        border-color: transparent;
        box-shadow: 0 6px 18px -4px rgba(212, 175, 55, 0.5);
      }
      .mc-icon-btn.is-danger:hover {
        border-color: #EF4444;
        color: #EF4444;
        background: rgba(239, 68, 68, 0.08);
      }
    `}</style>
  );
}