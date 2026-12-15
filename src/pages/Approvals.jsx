import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2, XCircle, Send, Hourglass, Sparkles,
  Search, X, Filter, MapPin, Package, Calendar, ArrowRight,
  Inbox, Clock, User, ClipboardList, AlertTriangle, Loader2
} from "lucide-react";
import { useAuthStore, ROLES } from "../stores/authStore";
import { useRequests } from "../hooks/useRequests";
import RequestStatusBadge from "../components/requests/RequestStatusBadge";

const STATUS_FILTERS = [
  { key: "all",       label: "Semua",       icon: Filter },
  { key: "pending",   label: "Menunggu",    icon: Hourglass },
  { key: "forwarded", label: "Diteruskan",  icon: Send },
];

export default function Approvals() {
  const { profile } = useAuthStore();
  const role = profile?.role;

  const isWakasek = role === ROLES.WAKASEK;
  const isKepsek = role === ROLES.KEPSEK;
  const isDeveloper = role === ROLES.DEVELOPER;

  const statusFilter = isWakasek ? "pending" : isKepsek ? "forwarded" : null;

  const { requests, loading, forwardToKepsek, approve, reject, fetch } = useRequests({
    status: statusFilter,
  });

  const [busyId, setBusyId] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 30);
    return () => clearTimeout(t);
  }, []);

  const filtered = useMemo(() => {
    return requests.filter((r) => {
      if (filterStatus !== "all" && r.status !== filterStatus) return false;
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
  }, [requests, search, filterStatus]);

  const stats = useMemo(() => ({
    total: requests.length,
    pending: requests.filter((r) => r.status === "pending").length,
    forwarded: requests.filter((r) => r.status === "forwarded").length,
  }), [requests]);

  const handleReject = async (id) => {
    const reason = prompt("Alasan penolakan:");
    if (!reason) return;
    try {
      setBusyId(id);
      await reject(id, reason);
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleForward = async (id) => {
    if (!confirm("Teruskan permintaan ini ke Kepala Sekolah?")) return;
    try {
      setBusyId(id);
      await forwardToKepsek(id);
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleApprove = async (id) => {
    if (!confirm("Setujui permintaan ini? Barang akan otomatis ditambahkan ke lokasi tujuan.")) return;
    try {
      setBusyId(id);
      await approve(id);
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className={`mc-appr ${mounted ? "is-mounted" : ""}`}>
      <ApprovalsStyles />

      {/* HEADER */}
      <div className="mc-appr-head">
        <div className="mc-appr-head-text">
          <div className="mc-appr-eyebrow">
            <Sparkles size={12} /> Manajemen Approval
          </div>
          <h1 className="mc-appr-title">
            <span className="mc-appr-title-icon">
              {isWakasek ? <Send size={22} /> : isKepsek ? <CheckCircle2 size={22} /> : <ClipboardList size={22} />}
            </span>
            {isWakasek
              ? "Teruskan Permintaan ke Kepsek"
              : isKepsek
              ? "Keputusan Persetujuan"
              : "Approval Permintaan"}
          </h1>
          <p className="mc-appr-sub">
            {isWakasek
              ? "Verifikasi permintaan dari guru lalu teruskan ke Kepala Sekolah."
              : isKepsek
              ? "Setujui atau tolak permintaan yang sudah diverifikasi Wakasek."
              : "Daftar permintaan yang menunggu diproses."}
          </p>
        </div>
      </div>

      {/* STATS */}
      {requests.length > 0 && (
        <div className="mc-appr-stats">
          {[
            { label: "Total Antrean", value: stats.total, icon: ClipboardList, color: "#D4AF37" },
            { label: "Menunggu Wakasek", value: stats.pending, icon: Hourglass, color: "#F59E0B" },
            { label: "Diteruskan ke Kepsek", value: stats.forwarded, icon: Send, color: "#3B82F6" },
          ].map((s, i) => (
            <div
              key={s.label}
              className="mc-appr-stat"
              style={{ animationDelay: `${i * 0.06}s`, "--stat-accent": s.color }}
            >
              <span
                className="mc-appr-stat-icon"
                style={{ background: `${s.color}18`, color: s.color }}
              >
                <s.icon size={16} />
              </span>
              <div className="mc-appr-stat-body">
                <p className="mc-appr-stat-val">{s.value}</p>
                <p className="mc-appr-stat-lbl">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TOOLBAR */}
      {requests.length > 0 && (
        <div className="mc-appr-toolbar">
          <div className="mc-appr-search-wrap">
            <Search size={18} className="mc-appr-search-icon" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari keperluan, guru, atau lokasi..."
              className="mc-appr-search-input"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="mc-appr-search-clear"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <div className="mc-appr-filter-chips">
            {STATUS_FILTERS.map((f) => {
              const disabled =
                (f.key === "pending" && isKepsek) ||
                (f.key === "forwarded" && isWakasek);
              return (
                <button
                  key={f.key}
                  onClick={() => !disabled && setFilterStatus(f.key)}
                  disabled={disabled}
                  className={`mc-appr-chip ${filterStatus === f.key ? "is-active" : ""} ${disabled ? "is-disabled" : ""}`}
                >
                  <f.icon size={12} />
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* LIST */}
      {loading ? (
        <div className="mc-appr-skeleton">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="mc-appr-skel-card"
              style={{ animationDelay: `${i * 0.08}s` }}
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mc-appr-empty">
          <div className="mc-appr-empty-icon">
            {search || filterStatus !== "all"
              ? <Search size={34} />
              : <Inbox size={34} />}
          </div>
          <h3 className="mc-appr-empty-title">
            {search || filterStatus !== "all"
              ? "Tidak ada hasil"
              : isWakasek
              ? "Tidak ada permintaan masuk"
              : isKepsek
              ? "Tidak ada permintaan menunggu keputusan"
              : "Tidak ada permintaan"}
          </h3>
          <p className="mc-appr-empty-sub">
            {search || filterStatus !== "all"
              ? "Coba ubah kata kunci atau filter."
              : isWakasek
              ? "Permintaan baru dari guru akan muncul di sini."
              : isKepsek
              ? "Permintaan yang sudah diteruskan Wakasek akan muncul di sini."
              : "Belum ada permintaan."}
          </p>
        </div>
      ) : (
        <div className="mc-appr-list">
          {filtered.map((r, i) => {
            const isBusy = busyId === r.id;
            const canForward = isWakasek && r.status === "pending";
            const canApprove = isKepsek && r.status === "forwarded";
            return (
              <div
                key={r.id}
                className={`mc-appr-card ${isBusy ? "is-busy" : ""}`}
                style={{ animationDelay: `${i * 0.04}s` }}
              >
                {/* HEAD */}
                <div className="mc-appr-card-head">
                  <div className="mc-appr-card-user">
                    <div className="mc-appr-card-avatar">
                      {(r.requester?.full_name || "?")[0].toUpperCase()}
                    </div>
                    <div className="mc-appr-card-user-info">
                      <p className="mc-appr-card-name">
                        {r.requester?.full_name || "Tanpa Nama"}
                        {r.priority === "mendesak" && (
                          <span className="mc-appr-urgent">MENDESAK</span>
                        )}
                      </p>
                      <p className="mc-appr-card-date">
                        <Calendar size={11} />
                        {new Date(r.created_at).toLocaleString("id-ID", {
                          day: "numeric", month: "short", year: "numeric",
                          hour: "2-digit", minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                  <RequestStatusBadge status={r.status} />
                </div>

                {/* PURPOSE */}
                <div className="mc-appr-card-purpose">
                  {r.purpose || "(Tanpa keperluan)"}
                </div>

                {/* LOCATION */}
                {r.target_location && (
                  <div className="mc-appr-card-loc">
                    <MapPin size={13} />
                    <span>Tujuan: <strong>{r.target_location.name}</strong></span>
                  </div>
                )}

                {/* ITEMS */}
                {r.item_request_items && r.item_request_items.length > 0 && (
                  <div className="mc-appr-card-items">
                    <div className="mc-appr-card-items-label">
                      <Package size={12} /> Barang yang diminta
                    </div>
                    <div className="mc-appr-card-items-list">
                      {r.item_request_items.map((it) => (
                        <span key={it.id} className="mc-appr-card-item">
                          <Package size={11} />
                          {it.item?.name || it.item_name || "(Tanpa nama)"}
                          <span className="mc-appr-card-qty">×{it.quantity}</span>
                          {it.unit && <span className="mc-appr-card-unit">{it.unit}</span>}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* NOTES */}
                {r.notes && (
                  <div className="mc-appr-card-notes">
                    <strong>Catatan:</strong> <span>{r.notes}</span>
                  </div>
                )}

                {/* ACTIONS */}
                <div className="mc-appr-card-actions">
                  <div className="mc-appr-card-actions-left">
                    {canForward && (
                      <>
                        <button
                          onClick={() => handleForward(r.id)}
                          disabled={isBusy}
                          className="mc-appr-btn mc-appr-btn-primary"
                        >
                          {isBusy ? (
                            <><Loader2 size={14} className="mc-appr-spin" /> Memproses...</>
                          ) : (
                            <><Send size={14} /> Teruskan ke Kepsek</>
                          )}
                        </button>
                        <button
                          onClick={() => handleReject(r.id)}
                          disabled={isBusy}
                          className="mc-appr-btn mc-appr-btn-danger"
                        >
                          <XCircle size={14} /> Tolak
                        </button>
                      </>
                    )}
                    {canApprove && (
                      <>
                        <button
                          onClick={() => handleApprove(r.id)}
                          disabled={isBusy}
                          className="mc-appr-btn mc-appr-btn-success"
                        >
                          {isBusy ? (
                            <><Loader2 size={14} className="mc-appr-spin" /> Memproses...</>
                          ) : (
                            <><CheckCircle2 size={14} /> Setujui</>
                          )}
                        </button>
                        <button
                          onClick={() => handleReject(r.id)}
                          disabled={isBusy}
                          className="mc-appr-btn mc-appr-btn-danger"
                        >
                          <XCircle size={14} /> Tolak
                        </button>
                      </>
                    )}
                  </div>
                  <Link
                    to={`/requests/${r.id}`}
                    className="mc-appr-card-link"
                  >
                    Lihat Detail <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ApprovalsStyles() {
  return (
    <style>{`
      .mc-appr {
        display: flex; flex-direction: column;
        gap: 1.25rem; padding-bottom: 2.5rem;
        position: relative;
      }
      .mc-appr > * {
        opacity: 0; transform: translateY(14px);
        transition: opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1),
                    transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .mc-appr.is-mounted > * { opacity: 1; transform: translateY(0); }
      .mc-appr.is-mounted > *:nth-child(1) { transition-delay: 0s; }
      .mc-appr.is-mounted > *:nth-child(2) { transition-delay: 0.06s; }
      .mc-appr.is-mounted > *:nth-child(3) { transition-delay: 0.12s; }
      .mc-appr.is-mounted > *:nth-child(4) { transition-delay: 0.18s; }

      .mc-appr-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-direction: column; }
      @media (min-width: 768px) { .mc-appr-head { flex-direction: row; align-items: center; } }
      .mc-appr-head-text { flex: 1; min-width: 0; }
      .mc-appr-eyebrow {
        display: inline-flex; align-items: center; gap: 0.35rem;
        font-size: 0.7rem; font-weight: 700;
        color: var(--gold);
        background: var(--gold-soft);
        border: 1px solid color-mix(in srgb, var(--gold) 40%, transparent);
        padding: 0.3rem 0.7rem; border-radius: 999px;
        text-transform: uppercase; letter-spacing: 0.08em;
        margin-bottom: 0.6rem;
      }
      .mc-appr-title {
        display: flex; align-items: center; gap: 0.75rem;
        font-family: 'Playfair Display', Georgia, serif;
        font-size: 1.85rem; font-weight: 800;
        color: var(--text-main);
        letter-spacing: -0.02em;
        margin: 0 0 0.35rem 0;
      }
      .mc-appr-title-icon {
        width: 44px; height: 44px; border-radius: 12px;
        background: linear-gradient(135deg, var(--gold) 0%, var(--maroon-light) 100%);
        border: 1px solid color-mix(in srgb, var(--gold) 40%, transparent);
        color: #fff;
        display: inline-flex; align-items: center; justify-content: center;
        box-shadow: 0 4px 16px -4px color-mix(in srgb, var(--gold) 40%, transparent);
        flex-shrink: 0;
      }
      .mc-appr-sub {
        font-size: 0.88rem;
        color: var(--text-muted);
        margin: 0;
        max-width: 620px;
      }
      @media (max-width: 640px) {
        .mc-appr-title { font-size: 1.5rem; }
        .mc-appr-title-icon { width: 36px; height: 36px; }
      }

      /* STATS */
      .mc-appr-stats {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 0.7rem;
      }
      @media (max-width: 640px) {
        .mc-appr-stats { grid-template-columns: 1fr; }
      }
      .mc-appr-stat {
        display: flex; align-items: center; gap: 0.65rem;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 0.85rem 1rem;
        position: relative; overflow: hidden;
        animation: mc-appr-stat-in 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
        transition: transform 0.25s, border-color 0.25s;
      }
      @keyframes mc-appr-stat-in {
        from { opacity: 0; transform: translateY(8px) scale(0.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .mc-appr-stat::before {
        content: '';
        position: absolute; top: 0; left: 0; right: 0; height: 3px;
        background: linear-gradient(90deg, transparent, var(--stat-accent, var(--gold)), transparent);
        opacity: 0; transition: opacity 0.3s;
      }
      .mc-appr-stat:hover {
        transform: translateY(-2px);
        border-color: color-mix(in srgb, var(--stat-accent, var(--gold)) 40%, var(--border));
      }
      .mc-appr-stat:hover::before { opacity: 1; }
      .mc-appr-stat-icon {
        width: 38px; height: 38px;
        border-radius: 10px;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0;
      }
      .mc-appr-stat-body { min-width: 0; flex: 1; }
      .mc-appr-stat-val {
        font-family: 'Playfair Display', Georgia, serif;
        font-size: 1.25rem; font-weight: 800;
        color: var(--text-main);
        line-height: 1;
        font-variant-numeric: tabular-nums;
      }
      .mc-appr-stat-lbl {
        font-size: 0.68rem; font-weight: 600;
        color: var(--text-muted);
        text-transform: uppercase; letter-spacing: 0.04em;
        margin-top: 3px;
      }

      /* TOOLBAR */
      .mc-appr-toolbar {
        display: flex; flex-direction: column; gap: 0.75rem;
      }
      @media (min-width: 768px) {
        .mc-appr-toolbar { flex-direction: row; align-items: center; }
      }
      .mc-appr-search-wrap { position: relative; flex: 1; }
      .mc-appr-search-icon {
        position: absolute; left: 1rem; top: 50%;
        transform: translateY(-50%);
        color: var(--text-muted);
        pointer-events: none;
      }
      .mc-appr-search-input {
        width: 100%;
        padding: 0.75rem 2.9rem 0.75rem 2.9rem;
        border-radius: 12px;
        border: 1.5px solid var(--border);
        background: var(--surface);
        color: var(--text-main);
        font-size: 0.88rem; font-family: inherit;
        transition: all 0.2s;
      }
      .mc-appr-search-input:focus {
        outline: none;
        border-color: var(--gold);
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--gold) 18%, transparent);
      }
      .mc-appr-search-clear {
        position: absolute; right: 0.75rem; top: 50%;
        transform: translateY(-50%);
        width: 24px; height: 24px; border-radius: 50%;
        border: 1px solid var(--border);
        background: var(--background);
        color: var(--text-muted);
        display: flex; align-items: center; justify-content: center;
        cursor: pointer; transition: all 0.2s;
      }
      .mc-appr-search-clear:hover {
        background: var(--gold); color: white;
        border-color: var(--gold);
        transform: translateY(-50%) rotate(90deg);
      }
      .mc-appr-filter-chips {
        display: flex; gap: 0.4rem;
        overflow-x: auto; padding-bottom: 2px;
        scrollbar-width: none;
      }
      .mc-appr-filter-chips::-webkit-scrollbar { display: none; }
      .mc-appr-chip {
        display: inline-flex; align-items: center; gap: 0.3rem;
        padding: 0.45rem 0.8rem;
        border-radius: 999px;
        border: 1px solid var(--border);
        background: var(--surface);
        color: var(--text-muted);
        font-size: 0.75rem; font-weight: 600;
        cursor: pointer; transition: all 0.2s;
        white-space: nowrap; flex-shrink: 0;
        font-family: inherit;
      }
      .mc-appr-chip:hover:not(.is-disabled) {
        border-color: color-mix(in srgb, var(--gold) 50%, var(--border));
        color: var(--text-main);
      }
      .mc-appr-chip.is-active {
        background: linear-gradient(135deg, var(--gold) 0%, var(--maroon-light) 100%);
        color: white; border-color: transparent;
        box-shadow: 0 4px 12px -2px color-mix(in srgb, var(--gold) 45%, transparent);
      }
      .mc-appr-chip.is-disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      /* LIST */
      .mc-appr-list {
        display: flex; flex-direction: column;
        gap: 0.75rem;
      }
      .mc-appr-card {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 16px;
        padding: 1.15rem 1.25rem;
        animation: mc-appr-card-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
        transition: border-color 0.25s, box-shadow 0.25s, transform 0.25s;
        position: relative; overflow: hidden;
      }
      @keyframes mc-appr-card-in {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .mc-appr-card:hover {
        border-color: color-mix(in srgb, var(--gold) 40%, var(--border));
        box-shadow: 0 12px 28px -12px rgba(0, 0, 0, 0.12);
      }
      .mc-appr-card.is-busy {
        opacity: 0.65;
        pointer-events: none;
      }

      .mc-appr-card-head {
        display: flex; justify-content: space-between;
        align-items: flex-start;
        gap: 0.75rem;
        margin-bottom: 0.75rem;
      }
      .mc-appr-card-user {
        display: flex; align-items: center;
        gap: 0.65rem;
        min-width: 0;
      }
      .mc-appr-card-avatar {
        width: 40px; height: 40px;
        border-radius: 11px;
        background: var(--gold-soft);
        color: var(--gold);
        border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
        display: flex; align-items: center; justify-content: center;
        font-weight: 800; font-size: 0.9rem;
        flex-shrink: 0;
      }
      .mc-appr-card-user-info { min-width: 0; }
      .mc-appr-card-name {
        font-weight: 700;
        font-size: 0.9rem;
        color: var(--text-main);
        display: flex; align-items: center; gap: 0.4rem;
        margin: 0 0 2px 0;
        flex-wrap: wrap;
      }
      .mc-appr-urgent {
        font-size: 0.58rem; font-weight: 800;
        background: rgba(239, 68, 68, 0.12);
        color: #DC2626;
        padding: 0.1rem 0.4rem;
        border-radius: 4px;
        letter-spacing: 0.05em;
      }
      .mc-appr-card-date {
        display: inline-flex; align-items: center; gap: 0.3rem;
        font-size: 0.72rem;
        color: var(--text-muted);
        margin: 0;
      }

      .mc-appr-card-purpose {
        font-size: 1rem; font-weight: 700;
        color: var(--text-main);
        margin-bottom: 0.6rem;
        line-height: 1.4;
      }
      .mc-appr-card-loc {
        display: inline-flex; align-items: center; gap: 0.35rem;
        font-size: 0.78rem;
        color: var(--gold);
        background: var(--gold-soft);
        border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
        padding: 0.3rem 0.65rem;
        border-radius: 8px;
        margin-bottom: 0.75rem;
        font-weight: 600;
      }
      .mc-appr-card-loc strong { color: var(--text-main); font-weight: 800; }

      .mc-appr-card-items {
        background: var(--background);
        border: 1px solid var(--border);
        border-radius: 10px;
        padding: 0.7rem 0.85rem;
        margin-bottom: 0.75rem;
      }
      .mc-appr-card-items-label {
        display: flex; align-items: center; gap: 0.3rem;
        font-size: 0.68rem; font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--text-muted);
        margin-bottom: 0.5rem;
      }
      .mc-appr-card-items-label svg { color: var(--gold); }
      .mc-appr-card-items-list {
        display: flex; flex-wrap: wrap;
        gap: 0.35rem;
      }
      .mc-appr-card-item {
        display: inline-flex; align-items: center;
        gap: 0.3rem;
        font-size: 0.78rem;
        font-weight: 600;
        color: var(--text-main);
        background: var(--surface);
        border: 1px solid var(--border);
        padding: 0.3rem 0.6rem;
        border-radius: 7px;
      }
      .mc-appr-card-item svg { color: var(--gold); flex-shrink: 0; }
      .mc-appr-card-qty {
        color: var(--gold);
        font-weight: 800;
        font-variant-numeric: tabular-nums;
      }
      .mc-appr-card-unit {
        font-size: 0.65rem;
        color: var(--text-muted);
        font-weight: 500;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      .mc-appr-card-notes {
        background: var(--background);
        border-left: 3px solid var(--gold);
        border-radius: 6px;
        padding: 0.55rem 0.85rem;
        font-size: 0.78rem;
        color: var(--text-muted);
        margin-bottom: 0.75rem;
        line-height: 1.55;
        font-style: italic;
      }
      .mc-appr-card-notes strong {
        font-style: normal;
        color: var(--text-main);
        font-weight: 700;
      }

      .mc-appr-card-actions {
        display: flex; justify-content: space-between;
        align-items: center;
        gap: 0.75rem;
        padding-top: 0.75rem;
        border-top: 1px dashed var(--border);
        flex-wrap: wrap;
      }
      .mc-appr-card-actions-left {
        display: flex; gap: 0.5rem;
        flex-wrap: wrap;
      }
      .mc-appr-card-link {
        display: inline-flex; align-items: center; gap: 0.3rem;
        font-size: 0.78rem; font-weight: 700;
        color: var(--gold);
        text-decoration: none;
        padding: 0.4rem 0.65rem;
        border-radius: 8px;
        transition: all 0.2s;
      }
      .mc-appr-card-link:hover {
        background: var(--gold-soft);
      }

      .mc-appr-btn {
        display: inline-flex; align-items: center; justify-content: center;
        gap: 0.4rem;
        padding: 0.55rem 1rem;
        border-radius: 10px;
        font-size: 0.8rem; font-weight: 700;
        border: 1.5px solid transparent;
        cursor: pointer; transition: all 0.2s cubic-bezier(0.34,1.56,0.64,1);
        font-family: inherit;
        white-space: nowrap;
      }
      .mc-appr-btn:disabled { opacity: 0.6; cursor: not-allowed; }
      .mc-appr-btn-primary {
        background: linear-gradient(135deg, var(--gold) 0%, var(--maroon-light) 100%);
        color: white;
        box-shadow: 0 4px 12px -2px color-mix(in srgb, var(--gold) 45%, transparent);
      }
      .mc-appr-btn-primary:hover:not(:disabled) {
        transform: translateY(-1px);
        box-shadow: 0 8px 20px -4px color-mix(in srgb, var(--gold) 55%, transparent);
        filter: brightness(1.05);
      }
      .mc-appr-btn-success {
        background: linear-gradient(135deg, #10B981 0%, #047857 100%);
        color: white;
        box-shadow: 0 4px 12px -2px rgba(16,185,129,0.45);
      }
      .mc-appr-btn-success:hover:not(:disabled) {
        transform: translateY(-1px);
        box-shadow: 0 8px 20px -4px rgba(16,185,129,0.55);
        filter: brightness(1.05);
      }
      .mc-appr-btn-danger {
        background: var(--surface);
        color: #DC2626;
        border-color: rgba(239,68,68,0.3);
      }
      .mc-appr-btn-danger:hover:not(:disabled) {
        background: rgba(239,68,68,0.08);
        border-color: #EF4444;
        transform: translateY(-1px);
      }
      .mc-appr-spin { animation: mc-appr-spin 0.9s linear infinite; }
      @keyframes mc-appr-spin { to { transform: rotate(360deg); } }

      /* SKELETON */
      .mc-appr-skeleton {
        display: flex; flex-direction: column;
        gap: 0.75rem;
      }
      .mc-appr-skel-card {
        height: 180px; border-radius: 16px;
        background: var(--background);
        animation: mc-appr-pulse 1.5s ease-in-out infinite;
      }
      @keyframes mc-appr-pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }

      /* EMPTY */
      .mc-appr-empty {
        text-align: center;
        padding: 3rem 1.5rem;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 16px;
      }
      .mc-appr-empty-icon {
        width: 76px; height: 76px;
        border-radius: 50%;
        background: var(--background);
        border: 1px solid var(--border);
        color: var(--text-muted);
        display: flex; align-items: center; justify-content: center;
        margin: 0 auto 0.75rem;
        animation: mc-appr-icon-float 3s ease-in-out infinite;
      }
      @keyframes mc-appr-icon-float {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-6px); }
      }
      .mc-appr-empty-title {
        font-family: 'Playfair Display', Georgia, serif;
        font-size: 1.15rem; font-weight: 700;
        color: var(--text-main);
        margin: 0 0 0.35rem 0;
      }
      .mc-appr-empty-sub {
        font-size: 0.88rem;
        color: var(--text-muted);
        max-width: 420px;
        margin: 0 auto;
        line-height: 1.55;
      }

      @media (max-width: 640px) {
        .mc-appr-card { padding: 1rem; }
        .mc-appr-card-actions { flex-direction: column; align-items: stretch; }
        .mc-appr-card-actions-left { width: 100%; }
        .mc-appr-btn { flex: 1; justify-content: center; }
        .mc-appr-card-link { justify-content: center; }
      }
    `}</style>
  );
}