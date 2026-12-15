import { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ClipboardList, Search, X, Filter, MapPin,
  Package, Calendar, ArrowRight, Sparkles, Inbox,
  Hourglass, CheckCircle2, XCircle, Send
} from "lucide-react";
import { useAuthStore, ROLES } from "../stores/authStore";
import { useRequests } from "../hooks/useRequests";
import RequestStatusBadge from "../components/requests/RequestStatusBadge";

const STATUS_FILTERS = [
  { key: "all",        label: "Semua",       icon: Filter },
  { key: "pending",    label: "Menunggu",    icon: Hourglass },
  { key: "forwarded",  label: "Diteruskan",  icon: Send },
  { key: "approved",   label: "Disetujui",   icon: CheckCircle2 },
  { key: "rejected",   label: "Ditolak",     icon: XCircle },
  { key: "completed",  label: "Selesai",     icon: CheckCircle2 },
];

export default function Requests({ all = false }) {
  const { profile } = useAuthStore();
  const role = profile?.role;
  const isGuru = role === ROLES.GURU;
  const onlyMine = !all && isGuru;

  const { requests, loading } = useRequests({ onlyMine });
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 30);
    return () => clearTimeout(t);
  }, []);

  const filtered = useMemo(() => {
    return requests.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          (r.purpose || "").toLowerCase().includes(q) ||
          (r.requester?.full_name || "").toLowerCase().includes(q) ||
          (r.target_location?.name || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [requests, statusFilter, search]);

  const stats = useMemo(() => ({
    total: requests.length,
    pending: requests.filter(r => r.status === "pending").length,
    forwarded: requests.filter(r => r.status === "forwarded").length,
    approved: requests.filter(r => r.status === "approved").length,
    rejected: requests.filter(r => r.status === "rejected").length,
    completed: requests.filter(r => r.status === "completed").length,
  }), [requests]);

  return (
    <div className={`mc-req-page ${mounted ? "is-mounted" : ""}`}>
      <RequestsStyles />

      {/* HEADER — tanpa tombol Buat Permintaan */}
      <div className="mc-req-page-head">
        <div>
          <div className="mc-req-page-eyebrow">
            <Sparkles size={12} /> Manajemen Permintaan
          </div>
          <h1 className="mc-req-page-title">
            <span className="mc-req-page-title-icon">
              <ClipboardList size={22} />
            </span>
            {onlyMine ? "Permintaan Saya" : "Semua Permintaan"}
          </h1>
          <p className="mc-req-page-sub">
            {onlyMine
              ? "Riwayat permintaan yang Anda ajukan. Untuk mengajukan permintaan baru, buka halaman Barang."
              : "Pantau semua permintaan barang dari guru."}
          </p>
        </div>
      </div>

      {/* STATS */}
      <div className="mc-req-page-stats">
        {[
          { label: "Total",       value: stats.total,     icon: ClipboardList, color: "#D4AF37" },
          { label: "Menunggu",    value: stats.pending,   icon: Hourglass,     color: "#F59E0B" },
          { label: "Diteruskan",  value: stats.forwarded, icon: Send,          color: "#3B82F6" },
          { label: "Disetujui",   value: stats.approved,  icon: CheckCircle2,  color: "#10B981" },
          { label: "Ditolak",     value: stats.rejected,  icon: XCircle,       color: "#EF4444" },
        ].map((s, i) => (
          <div
            key={s.label}
            className="mc-req-stat"
            style={{ animationDelay: `${i * 0.05}s`, "--stat-accent": s.color }}
          >
            <span className="mc-req-stat-icon" style={{ background: `${s.color}18`, color: s.color }}>
              <s.icon size={14} />
            </span>
            <div className="mc-req-stat-body">
              <p className="mc-req-stat-val">{s.value}</p>
              <p className="mc-req-stat-lbl">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* TOOLBAR */}
      <div className="mc-req-toolbar">
        <div className="mc-req-search-wrap">
          <Search size={18} className="mc-req-search-icon" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari keperluan, guru, atau lokasi..."
            className="mc-req-search-input"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="mc-req-search-clear"
              aria-label="Clear"
            >
              <X size={14} />
            </button>
          )}
        </div>
        <div className="mc-req-filter-chips">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setStatusFilter(f.key)}
              className={`mc-req-chip ${statusFilter === f.key ? "is-active" : ""}`}
            >
              <f.icon size={12} />
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* LIST */}
      {loading ? (
        <div className="mc-req-skeleton">
          {[1, 2, 3].map((i) => (
            <div key={i} className="mc-req-skel-card" style={{ animationDelay: `${i * 0.08}s` }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mc-req-empty">
          <div className="mc-req-empty-icon">
            {search || statusFilter !== "all" ? <Search size={32} /> : <Inbox size={32} />}
          </div>
          <h3 className="mc-req-empty-title">
            {search || statusFilter !== "all"
              ? "Tidak ada hasil"
              : "Belum ada permintaan"}
          </h3>
          <p className="mc-req-empty-sub">
            {search || statusFilter !== "all"
              ? "Coba ubah kata kunci atau filter."
              : isGuru
              ? "Belum ada permintaan. Ajukan penambahan barang dari halaman Barang."
              : "Permintaan dari guru akan muncul di sini."}
          </p>
        </div>
      ) : (
        <div className="mc-req-list">
          {filtered.map((r, i) => (
            <Link
              key={r.id}
              to={`/requests/${r.id}`}
              className="mc-req-card"
              style={{ animationDelay: `${i * 0.04}s` }}
            >
              <div className="mc-req-card-head">
                <div className="mc-req-card-user">
                  <div className="mc-req-card-avatar">
                    {(r.requester?.full_name || "?")[0].toUpperCase()}
                  </div>
                  <div className="mc-req-card-user-info">
                    <p className="mc-req-card-name">
                      {r.requester?.full_name || "Tanpa Nama"}
                      {r.priority === "mendesak" && (
                        <span className="mc-req-urgent">MENDESAK</span>
                      )}
                    </p>
                    <p className="mc-req-card-date">
                      <Calendar size={11} />
                      {new Date(r.created_at).toLocaleString("id-ID", {
                        day: "numeric", month: "short", year: "numeric",
                        hour: "2-digit", minute: "2-digit"
                      })}
                    </p>
                  </div>
                </div>
                <RequestStatusBadge status={r.status} />
              </div>

              <div className="mc-req-card-purpose">
                {r.purpose || "(Tanpa keperluan)"}
              </div>

              {r.target_location && (
                <div className="mc-req-card-loc">
                  <MapPin size={13} />
                  <span>{r.target_location.name}</span>
                </div>
              )}

              <div className="mc-req-card-items">
                {r.item_request_items?.slice(0, 3).map((it) => (
                  <span key={it.id} className="mc-req-card-item-chip">
                    <Package size={11} />
                    {it.item?.name || it.item_name || "(Tanpa nama)"}
                    <span className="mc-req-card-qty">×{it.quantity}</span>
                  </span>
                ))}
                {(r.item_request_items?.length || 0) > 3 && (
                  <span className="mc-req-card-item-chip mc-req-card-more">
                    +{r.item_request_items.length - 3} lainnya
                  </span>
                )}
              </div>

              <div className="mc-req-card-footer">
                <span className="mc-req-card-detail-link">
                  Lihat Detail <ArrowRight size={13} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function RequestsStyles() {
  return (
    <style>{`
      .mc-req-page {
        display: flex; flex-direction: column;
        gap: 1.25rem; padding-bottom: 2.5rem;
        position: relative;
      }
      .mc-req-page > * {
        opacity: 0; transform: translateY(14px);
        transition: opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1),
                    transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .mc-req-page.is-mounted > * { opacity: 1; transform: translateY(0); }
      .mc-req-page.is-mounted > *:nth-child(1) { transition-delay: 0s; }
      .mc-req-page.is-mounted > *:nth-child(2) { transition-delay: 0.06s; }
      .mc-req-page.is-mounted > *:nth-child(3) { transition-delay: 0.12s; }
      .mc-req-page.is-mounted > *:nth-child(4) { transition-delay: 0.18s; }

      .mc-req-page-head {
        display: flex; justify-content: space-between; align-items: flex-start;
        gap: 1rem; flex-direction: column;
      }
      @media (min-width: 768px) {
        .mc-req-page-head { flex-direction: row; align-items: center; }
      }
      .mc-req-page-eyebrow {
        display: inline-flex; align-items: center; gap: 0.35rem;
        font-size: 0.7rem; font-weight: 700;
        color: var(--gold, #D4AF37);
        background: var(--gold-soft, rgba(212,175,55,0.12));
        border: 1px solid color-mix(in srgb, var(--gold, #D4AF37) 40%, transparent);
        padding: 0.3rem 0.7rem; border-radius: 999px;
        text-transform: uppercase; letter-spacing: 0.08em;
        margin-bottom: 0.6rem;
      }
      .mc-req-page-title {
        display: flex; align-items: center; gap: 0.75rem;
        font-family: 'Playfair Display', Georgia, serif;
        font-size: 1.85rem; font-weight: 800;
        color: var(--text-main, #111827);
        letter-spacing: -0.02em; margin: 0 0 0.35rem 0;
      }
      .mc-req-page-title-icon {
        width: 44px; height: 44px; border-radius: 12px;
        background: linear-gradient(135deg, var(--gold, #D4AF37) 0%, var(--maroon-light, #B91C1C) 100%);
        border: 1px solid color-mix(in srgb, var(--gold, #D4AF37) 40%, transparent);
        color: #fff;
        display: inline-flex; align-items: center; justify-content: center;
        box-shadow: 0 4px 16px -4px color-mix(in srgb, var(--gold, #D4AF37) 40%, transparent);
        flex-shrink: 0;
      }
      .mc-req-page-sub {
        font-size: 0.88rem; color: var(--text-muted, #6b7280); margin: 0;
      }
      @media (max-width: 640px) {
        .mc-req-page-title { font-size: 1.5rem; }
        .mc-req-page-title-icon { width: 36px; height: 36px; }
      }

      .mc-req-page-stats {
        display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.7rem;
      }
      @media (min-width: 640px) {
        .mc-req-page-stats { grid-template-columns: repeat(5, 1fr); }
      }
      .mc-req-stat {
        display: flex; align-items: center; gap: 0.6rem;
        background: var(--surface, #fff);
        border: 1px solid var(--border, #e5e7eb);
        border-radius: 14px; padding: 0.8rem 0.9rem;
        position: relative; overflow: hidden;
        animation: mc-req-stat-in 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
        transition: transform 0.25s, border-color 0.25s;
      }
      @keyframes mc-req-stat-in {
        from { opacity: 0; transform: translateY(8px) scale(0.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .mc-req-stat::before {
        content: '';
        position: absolute; top: 0; left: 0; right: 0; height: 3px;
        background: linear-gradient(90deg, transparent, var(--stat-accent, var(--gold, #D4AF37)), transparent);
        opacity: 0; transition: opacity 0.3s;
      }
      .mc-req-stat:hover {
        transform: translateY(-2px);
        border-color: color-mix(in srgb, var(--stat-accent, var(--gold, #D4AF37)) 40%, var(--border, #e5e7eb));
      }
      .mc-req-stat:hover::before { opacity: 1; }
      .mc-req-stat-icon {
        width: 34px; height: 34px; border-radius: 9px;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0;
      }
      .mc-req-stat-body { min-width: 0; flex: 1; }
      .mc-req-stat-val {
        font-family: 'Playfair Display', Georgia, serif;
        font-size: 1.15rem; font-weight: 800;
        color: var(--text-main, #111827);
        line-height: 1; font-variant-numeric: tabular-nums;
      }
      .mc-req-stat-lbl {
        font-size: 0.68rem; font-weight: 600;
        color: var(--text-muted, #6b7280);
        text-transform: uppercase; letter-spacing: 0.04em;
        margin-top: 3px;
      }

      .mc-req-toolbar {
        display: flex; flex-direction: column; gap: 0.75rem;
      }
      @media (min-width: 768px) {
        .mc-req-toolbar { flex-direction: row; align-items: center; }
      }
      .mc-req-search-wrap { position: relative; flex: 1; }
      .mc-req-search-icon {
        position: absolute; left: 1rem; top: 50%;
        transform: translateY(-50%);
        color: var(--text-muted, #6b7280);
        pointer-events: none;
      }
      .mc-req-search-input {
        width: 100%;
        padding: 0.75rem 2.9rem 0.75rem 2.9rem;
        border-radius: 12px;
        border: 1.5px solid var(--border, #e5e7eb);
        background: var(--surface, #fff);
        color: var(--text-main, #111827);
        font-size: 0.88rem; font-family: inherit;
        transition: all 0.2s;
      }
      .mc-req-search-input:focus {
        outline: none;
        border-color: var(--gold, #D4AF37);
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--gold, #D4AF37) 18%, transparent);
      }
      .mc-req-search-clear {
        position: absolute; right: 0.75rem; top: 50%;
        transform: translateY(-50%);
        width: 24px; height: 24px; border-radius: 50%;
        border: 1px solid var(--border, #e5e7eb);
        background: var(--background, #f9fafb);
        color: var(--text-muted, #6b7280);
        display: flex; align-items: center; justify-content: center;
        cursor: pointer; transition: all 0.2s;
      }
      .mc-req-search-clear:hover {
        background: var(--gold, #D4AF37); color: #fff;
        border-color: var(--gold, #D4AF37);
        transform: translateY(-50%) rotate(90deg);
      }
      .mc-req-filter-chips {
        display: flex; gap: 0.4rem;
        overflow-x: auto; padding-bottom: 2px;
        scrollbar-width: none;
      }
      .mc-req-filter-chips::-webkit-scrollbar { display: none; }
      .mc-req-chip {
        display: inline-flex; align-items: center; gap: 0.3rem;
        padding: 0.45rem 0.8rem;
        border-radius: 999px;
        border: 1px solid var(--border, #e5e7eb);
        background: var(--surface, #fff);
        color: var(--text-muted, #6b7280);
        font-size: 0.75rem; font-weight: 600;
        cursor: pointer; transition: all 0.2s;
        white-space: nowrap; flex-shrink: 0;
        font-family: inherit;
      }
      .mc-req-chip:hover {
        border-color: color-mix(in srgb, var(--gold, #D4AF37) 50%, var(--border, #e5e7eb));
        color: var(--text-main, #111827);
      }
      .mc-req-chip.is-active {
        background: linear-gradient(135deg, var(--gold, #D4AF37) 0%, var(--maroon-light, #B91C1C) 100%);
        color: #fff; border-color: transparent;
        box-shadow: 0 4px 12px -2px color-mix(in srgb, var(--gold, #D4AF37) 45%, transparent);
      }

      .mc-req-list {
        display: flex; flex-direction: column; gap: 0.75rem;
      }
      .mc-req-card {
        display: block; text-decoration: none; color: inherit;
        background: var(--surface, #fff);
        border: 1px solid var(--border, #e5e7eb);
        border-radius: 16px; padding: 1.1rem 1.25rem;
        transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        position: relative; overflow: hidden;
        animation: mc-req-card-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      @keyframes mc-req-card-in {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .mc-req-card:hover {
        border-color: color-mix(in srgb, var(--gold, #D4AF37) 50%, var(--border, #e5e7eb));
        transform: translateY(-2px);
        box-shadow: 0 12px 28px -12px rgba(0, 0, 0, 0.15);
      }
      .mc-req-card-head {
        display: flex; justify-content: space-between; align-items: flex-start;
        gap: 0.75rem; margin-bottom: 0.75rem;
      }
      .mc-req-card-user {
        display: flex; align-items: center; gap: 0.65rem; min-width: 0;
      }
      .mc-req-card-avatar {
        width: 38px; height: 38px; border-radius: 10px;
        background: var(--gold-soft, rgba(212,175,55,0.12));
        color: var(--gold, #D4AF37);
        display: flex; align-items: center; justify-content: center;
        font-weight: 800; font-size: 0.85rem; flex-shrink: 0;
      }
      .mc-req-card-user-info { min-width: 0; }
      .mc-req-card-name {
        font-weight: 700; font-size: 0.88rem;
        color: var(--text-main, #111827);
        display: flex; align-items: center; gap: 0.4rem;
        margin: 0 0 2px 0;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .mc-req-urgent {
        font-size: 0.58rem; font-weight: 800;
        background: rgba(239, 68, 68, 0.12);
        color: #DC2626;
        padding: 0.1rem 0.4rem; border-radius: 4px;
        letter-spacing: 0.05em; flex-shrink: 0;
      }
      .mc-req-card-date {
        display: inline-flex; align-items: center; gap: 0.3rem;
        font-size: 0.7rem; color: var(--text-muted, #6b7280);
        margin: 0;
      }

      .mc-req-card-purpose {
        font-size: 0.92rem; font-weight: 600;
        color: var(--text-main, #111827);
        margin-bottom: 0.5rem; line-height: 1.4;
      }
      .mc-req-card-loc {
        display: inline-flex; align-items: center; gap: 0.3rem;
        font-size: 0.75rem; color: var(--gold, #D4AF37);
        background: var(--gold-soft, rgba(212,175,55,0.12));
        border: 1px solid color-mix(in srgb, var(--gold, #D4AF37) 30%, transparent);
        padding: 0.25rem 0.6rem; border-radius: 999px;
        margin-bottom: 0.6rem; font-weight: 600;
      }
      .mc-req-card-items {
        display: flex; flex-wrap: wrap; gap: 0.35rem;
        margin-bottom: 0.6rem;
      }
      .mc-req-card-item-chip {
        display: inline-flex; align-items: center; gap: 0.3rem;
        font-size: 0.72rem;
        color: var(--text-muted, #6b7280);
        background: var(--background, #f9fafb);
        border: 1px solid var(--border, #e5e7eb);
        padding: 0.25rem 0.55rem; border-radius: 7px;
        font-weight: 600;
      }
      .mc-req-card-qty {
        color: var(--gold, #D4AF37); font-weight: 800;
      }
      .mc-req-card-more {
        font-style: italic; color: var(--text-muted, #6b7280);
      }
      .mc-req-card-footer {
        display: flex; justify-content: flex-end;
        padding-top: 0.5rem;
        border-top: 1px dashed var(--border, #e5e7eb);
      }
      .mc-req-card-detail-link {
        display: inline-flex; align-items: center; gap: 0.3rem;
        font-size: 0.78rem; font-weight: 700;
        color: var(--gold, #D4AF37);
      }

      .mc-req-skeleton {
        display: flex; flex-direction: column; gap: 0.75rem;
      }
      .mc-req-skel-card {
        height: 140px; border-radius: 16px;
        background: var(--background, #f9fafb);
        animation: mc-req-pulse 1.5s ease-in-out infinite;
      }
      @keyframes mc-req-pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }

      .mc-req-empty {
        text-align: center; padding: 3rem 1.5rem;
        background: var(--surface, #fff);
        border: 1px solid var(--border, #e5e7eb);
        border-radius: 16px;
      }
      .mc-req-empty-icon {
        width: 68px; height: 68px; border-radius: 50%;
        background: var(--background, #f9fafb);
        border: 1px solid var(--border, #e5e7eb);
        color: var(--text-muted, #6b7280);
        display: flex; align-items: center; justify-content: center;
        margin: 0 auto 0.75rem;
      }
      .mc-req-empty-title {
        font-family: 'Playfair Display', Georgia, serif;
        font-size: 1.05rem; font-weight: 700;
        color: var(--text-main, #111827);
        margin: 0 0 0.35rem 0;
      }
      .mc-req-empty-sub {
        font-size: 0.85rem; color: var(--text-muted, #6b7280);
        max-width: 360px; margin: 0 auto;
      }
    `}</style>
  );
}