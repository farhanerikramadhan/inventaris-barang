import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft, Sparkles, ClipboardList, MapPin, Package, Calendar,
  CheckCircle2, XCircle, Clock, Send, User, FileText,
  Hash, AlertTriangle, Loader2, Info, ChevronRight, Home
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuthStore, ROLES } from "../stores/authStore";
import RequestStatusBadge from "../components/requests/RequestStatusBadge";

export default function RequestDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuthStore();
  const [req, setReq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errMsg, setErrMsg] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 30);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from("item_requests")
        .select(`
          *,
          target_location:target_location_id ( id, name ),
          requester:requester_id ( id, full_name ),
          forwarder:forwarded_by ( id, full_name ),
          approver:approved_by ( id, full_name ),
          rejector:rejected_by ( id, full_name ),
          item_request_items (
            id, item_id, item_name, quantity, unit, condition, notes,
            item:item_id ( id, name, quantity )
          )
        `)
        .eq("id", id)
        .maybeSingle();

      if (error) {
        console.error("REQ DETAIL ERROR:", error);
        setErrMsg(error.message);
        setReq(null);
      } else {
        setReq(data || null);
      }
      setLoading(false);
    })();
  }, [id]);

  if (loading) {
    return (
      <div className="mc-req-det">
        <RequestDetailStyles />
        <div className="mc-req-det-skel-breadcrumb" />
        <div className="mc-req-det-skel-hero" />
        <div className="mc-req-det-skel-card" />
        <div className="mc-req-det-skel-card" />
      </div>
    );
  }

  if (errMsg) {
    return (
      <div className="mc-req-det">
        <RequestDetailStyles />
        <div className="mc-req-det-empty">
          <div className="mc-req-det-empty-icon danger">
            <AlertTriangle size={40} />
          </div>
          <h2 className="mc-req-det-empty-title">Gagal Memuat Data</h2>
          <p className="mc-req-det-empty-sub">{errMsg}</p>
          <button
            onClick={() => navigate(-1)}
            className="mc-req-det-btn-primary"
          >
            <ArrowLeft size={16} /> Kembali
          </button>
        </div>
      </div>
    );
  }

  if (!req) {
    return (
      <div className="mc-req-det">
        <RequestDetailStyles />
        <div className="mc-req-det-empty">
          <div className="mc-req-det-empty-icon">
            <ClipboardList size={40} />
          </div>
          <h2 className="mc-req-det-empty-title">Permintaan Tidak Ditemukan</h2>
          <p className="mc-req-det-empty-sub">
            ID: <code>{id}</code>
          </p>
          <button
            onClick={() => navigate(-1)}
            className="mc-req-det-btn-primary"
          >
            <ArrowLeft size={16} /> Kembali
          </button>
        </div>
      </div>
    );
  }

  const isGuru = profile?.role === ROLES.GURU;
  const isOwner = req.requester_id === profile?.id;
  if (isGuru && !isOwner) {
    return (
      <div className="mc-req-det">
        <RequestDetailStyles />
        <div className="mc-req-det-empty">
          <div className="mc-req-det-empty-icon danger">
            <XCircle size={40} />
          </div>
          <h2 className="mc-req-det-empty-title">Akses Ditolak</h2>
          <p className="mc-req-det-empty-sub">
            Anda tidak berhak melihat permintaan ini.
          </p>
          <button
            onClick={() => navigate(-1)}
            className="mc-req-det-btn-primary"
          >
            <ArrowLeft size={16} /> Kembali
          </button>
        </div>
      </div>
    );
  }

  const items = req.item_request_items || [];
  const totalQty = items.reduce((s, it) => s + (it.quantity || 0), 0);

  return (
    <div className={`mc-req-det ${mounted ? "is-mounted" : ""}`}>
      <RequestDetailStyles />

      {/* BREADCRUMB */}
      <nav className="mc-req-det-breadcrumb">
        <Link
          to={
            isGuru
              ? "/requests"
              : profile?.role === ROLES.KEPSEK
              ? "/approvals"
              : "/requests/all"
          }
          className="mc-req-det-bc-link"
        >
          <Home size={14} /> Permintaan
        </Link>
        <ChevronRight size={14} className="mc-req-det-bc-sep" />
        <span className="mc-req-det-bc-current">Detail #{id?.slice(0, 8)}</span>
      </nav>

      {/* HERO */}
      <div className="mc-req-det-hero">
        <div className="mc-req-det-hero-bg">
          <div className="mc-req-det-hero-glow-1" />
          <div className="mc-req-det-hero-glow-2" />
          <div className="mc-req-det-hero-grid" />
        </div>

        <div className="mc-req-det-hero-inner">
          <div className="mc-req-det-hero-main">
            <div className="mc-req-det-eyebrow">
              <Sparkles size={12} /> Detail Permintaan
            </div>

            <h1 className="mc-req-det-title">
              {req.purpose || "(Tanpa keperluan)"}
            </h1>

            <div className="mc-req-det-meta">
              <span className="mc-req-det-meta-item">
                <User size={13} />
                {req.requester?.full_name || "-"}
              </span>
              <span className="mc-req-det-meta-item">
                <Calendar size={13} />
                {new Date(req.created_at).toLocaleString("id-ID", {
                  day: "numeric", month: "long", year: "numeric",
                  hour: "2-digit", minute: "2-digit",
                })}
              </span>
              {req.target_location && (
                <span className="mc-req-det-meta-item accent">
                  <MapPin size={13} />
                  {req.target_location.name}
                </span>
              )}
            </div>

            {req.priority === "mendesak" && (
              <span className="mc-req-det-urgent">MENDESAK</span>
            )}
          </div>

          <div className="mc-req-det-hero-status">
            <RequestStatusBadge status={req.status} />
          </div>
        </div>
      </div>

      {/* STAT BOXES */}
      <div className="mc-req-det-stats">
        <div className="mc-req-det-stat">
          <div className="mc-req-det-stat-icon" style={{ background: "rgba(212,175,55,0.12)", color: "#D4AF37" }}>
            <Package size={18} />
          </div>
          <div className="mc-req-det-stat-body">
            <p className="mc-req-det-stat-val">{items.length}</p>
            <p className="mc-req-det-stat-lbl">Jenis Barang</p>
          </div>
        </div>
        <div className="mc-req-det-stat">
          <div className="mc-req-det-stat-icon" style={{ background: "rgba(16,185,129,0.12)", color: "#10B981" }}>
            <Hash size={18} />
          </div>
          <div className="mc-req-det-stat-body">
            <p className="mc-req-det-stat-val">{totalQty}</p>
            <p className="mc-req-det-stat-lbl">Total Unit Diminta</p>
          </div>
        </div>
        <div className="mc-req-det-stat">
          <div className="mc-req-det-stat-icon" style={{ background: "rgba(139,92,246,0.12)", color: "#8B5CF6" }}>
            <MapPin size={18} />
          </div>
          <div className="mc-req-det-stat-body">
            <p className="mc-req-det-stat-val" style={{ fontSize: "1rem" }}>
              {req.target_location?.name || "-"}
            </p>
            <p className="mc-req-det-stat-lbl">Lokasi Tujuan</p>
          </div>
        </div>
      </div>

      {/* BARANG DIMINTA */}
      <div className="mc-req-det-card">
        <div className="mc-req-det-card-head">
          <div>
            <h3 className="mc-req-det-card-title">
              <Package size={18} /> Barang yang Diminta
            </h3>
            <p className="mc-req-det-card-sub">
              Daftar barang yang diajukan untuk ditambahkan ke lokasi tujuan.
            </p>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="mc-req-det-empty-tab">
            <Package size={32} />
            <p>Tidak ada barang dalam permintaan ini.</p>
          </div>
        ) : (
          <div className="mc-req-det-items">
            {items.map((it, i) => (
              <div key={it.id} className="mc-req-det-item">
                <div className="mc-req-det-item-num">{i + 1}</div>
                <div className="mc-req-det-item-body">
                  <div className="mc-req-det-item-name">
                    {it.item?.name || it.item_name || "(Tanpa nama)"}
                    {!it.item_id && (
                      <span className="mc-req-det-item-manual">tulis manual</span>
                    )}
                  </div>
                  {it.notes && (
                    <div className="mc-req-det-item-notes">{it.notes}</div>
                  )}
                </div>
                <div className="mc-req-det-item-qty">
                  <span className="mc-req-det-qty-num">{it.quantity}</span>
                  <span className="mc-req-det-qty-unit">{it.unit || "unit"}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CATATAN */}
      {req.notes && (
        <div className="mc-req-det-card mc-req-det-notes-card">
          <div className="mc-req-det-card-head">
            <div>
              <h3 className="mc-req-det-card-title">
                <FileText size={18} /> Catatan Pemohon
              </h3>
            </div>
          </div>
          <p className="mc-req-det-notes-text">{req.notes}</p>
        </div>
      )}

      {/* TIMELINE */}
      <div className="mc-req-det-card">
        <div className="mc-req-det-card-head">
          <div>
            <h3 className="mc-req-det-card-title">
              <Clock size={18} /> Riwayat Status
            </h3>
            <p className="mc-req-det-card-sub">
              Jejak persetujuan permintaan ini.
            </p>
          </div>
        </div>

        <div className="mc-req-det-timeline">
          <TimelineStep
            icon={User}
            title="Diajukan"
            by={req.requester?.full_name}
            at={req.created_at}
            done
            tone="gold"
          />
          <TimelineStep
            icon={Send}
            title="Diteruskan ke Kepsek"
            by={req.forwarder?.full_name}
            at={req.forwarded_at}
            done={!!req.forwarded_at}
            tone="blue"
          />
          {req.status === "rejected" ? (
            <TimelineStep
              icon={XCircle}
              title="Ditolak"
              by={req.rejector?.full_name}
              at={req.rejected_at}
              note={req.rejection_reason}
              done
              tone="red"
            />
          ) : (
            <TimelineStep
              icon={CheckCircle2}
              title="Disetujui Kepsek"
              by={req.approver?.full_name}
              at={req.approved_at}
              note={
                req.status === "approved"
                  ? `Barang ditambahkan ke ${req.target_location?.name || "-"}`
                  : undefined
              }
              done={!!req.approved_at}
              tone="green"
            />
          )}
          {req.status === "completed" && (
            <TimelineStep
              icon={CheckCircle2}
              title="Barang Diserahkan"
              at={req.completed_at}
              done
              tone="green"
            />
          )}
        </div>
      </div>

      {/* ACTION FOOTER */}
      <div className="mc-req-det-footer">
        <button
          onClick={() => navigate(-1)}
          className="mc-req-det-btn-ghost"
        >
          <ArrowLeft size={16} /> Kembali
        </button>
        {req.status === "pending" && profile?.role === ROLES.GURU && isOwner && (
          <div className="mc-req-det-footer-info">
            <Info size={13} /> Menunggu verifikasi Wakasek
          </div>
        )}
        {req.status === "forwarded" && profile?.role === ROLES.KEPSEK && (
          <Link to="/approvals" className="mc-req-det-btn-primary">
            Buka Approval <ChevronRight size={14} />
          </Link>
        )}
      </div>
    </div>
  );
}

function TimelineStep({ icon: Icon, title, by, at, note, done, tone = "gold" }) {
  return (
    <div className={`mc-req-det-step ${done ? "is-done" : ""} tone-${tone}`}>
      <div className="mc-req-det-step-marker">
        <div className="mc-req-det-step-icon">
          <Icon size={14} />
        </div>
      </div>
      <div className="mc-req-det-step-body">
        <div className="mc-req-det-step-title">{title}</div>
        {by && (
          <div className="mc-req-det-step-by">
            <User size={11} /> oleh {by}
          </div>
        )}
        {at && (
          <div className="mc-req-det-step-at">
            <Calendar size={11} /> {new Date(at).toLocaleString("id-ID")}
          </div>
        )}
        {note && <div className="mc-req-det-step-note">{note}</div>}
      </div>
    </div>
  );
}

/* ============================================================
   Styles
============================================================ */
function RequestDetailStyles() {
  return (
    <style>{`
      .mc-req-det {
        width: 100%; max-width: 1000px;
        display: flex; flex-direction: column;
        gap: 1.25rem; padding-bottom: 2.5rem;
        position: relative;
      }
      .mc-req-det > * {
        opacity: 0; transform: translateY(14px);
        transition: opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1),
                    transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .mc-req-det.is-mounted > * { opacity: 1; transform: translateY(0); }
      .mc-req-det.is-mounted > *:nth-child(1) { transition-delay: 0s; }
      .mc-req-det.is-mounted > *:nth-child(2) { transition-delay: 0.05s; }
      .mc-req-det.is-mounted > *:nth-child(3) { transition-delay: 0.10s; }
      .mc-req-det.is-mounted > *:nth-child(4) { transition-delay: 0.15s; }
      .mc-req-det.is-mounted > *:nth-child(5) { transition-delay: 0.20s; }
      .mc-req-det.is-mounted > *:nth-child(6) { transition-delay: 0.25s; }
      .mc-req-det.is-mounted > *:nth-child(7) { transition-delay: 0.30s; }

      /* BREADCRUMB */
      .mc-req-det-breadcrumb {
        display: flex; align-items: center;
        gap: 0.35rem;
        font-size: 0.85rem; font-weight: 500;
        flex-wrap: wrap;
      }
      .mc-req-det-bc-link {
        display: inline-flex; align-items: center; gap: 0.3rem;
        color: var(--text-muted);
        text-decoration: none;
        padding: 0.35rem 0.55rem;
        border-radius: 8px;
        transition: all 0.2s;
      }
      .mc-req-det-bc-link:hover {
        color: var(--gold, #D4AF37);
        background: var(--gold-soft, rgba(212,175,55,0.12));
      }
      .mc-req-det-bc-sep { color: var(--text-muted); opacity: 0.5; }
      .mc-req-det-bc-current {
        font-weight: 700; color: var(--text-main);
        padding: 0.35rem 0.55rem;
        font-family: 'JetBrains Mono', 'Courier New', monospace;
        font-size: 0.8rem;
      }

      /* HERO */
      .mc-req-det-hero {
        position: relative;
        background: linear-gradient(135deg, #16213E 0%, #0F172A 55%, #7F1D1D 100%);
        border-radius: 22px;
        overflow: hidden;
        box-shadow: 0 20px 40px -12px rgba(22, 33, 62, 0.4);
        isolation: isolate;
        color: white;
      }
      .mc-req-det-hero-bg { position: absolute; inset: 0; pointer-events: none; }
      .mc-req-det-hero-glow-1 {
        position: absolute; top: -50%; right: -10%;
        width: 380px; height: 380px; border-radius: 50%;
        background: radial-gradient(circle, rgba(212,175,55,0.28) 0%, transparent 70%);
        filter: blur(40px);
        animation: mc-req-det-float 8s ease-in-out infinite;
      }
      .mc-req-det-hero-glow-2 {
        position: absolute; bottom: -60%; left: -10%;
        width: 340px; height: 340px; border-radius: 50%;
        background: radial-gradient(circle, rgba(185,28,28,0.25) 0%, transparent 70%);
        filter: blur(50px);
        animation: mc-req-det-float 10s ease-in-out infinite reverse;
      }
      @keyframes mc-req-det-float {
        0%, 100% { transform: translate(0, 0) scale(1); }
        50% { transform: translate(-20px, 20px) scale(1.1); }
      }
      .mc-req-det-hero-grid {
        position: absolute; inset: 0;
        background-image:
          linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px);
        background-size: 40px 40px;
        mask-image: radial-gradient(ellipse at 70% 30%, black 20%, transparent 60%);
        -webkit-mask-image: radial-gradient(ellipse at 70% 30%, black 20%, transparent 60%);
      }
      .mc-req-det-hero-inner {
        position: relative; z-index: 2;
        padding: 2rem 2.25rem;
        display: flex; flex-direction: column;
        gap: 1rem;
        align-items: flex-start;
        justify-content: space-between;
      }
      @media (min-width: 768px) {
        .mc-req-det-hero-inner {
          flex-direction: row; align-items: flex-start;
        }
      }
      .mc-req-det-hero-main { flex: 1; min-width: 0; }
      .mc-req-det-eyebrow {
        display: inline-flex; align-items: center; gap: 0.35rem;
        font-size: 0.65rem; font-weight: 800;
        letter-spacing: 0.1em; text-transform: uppercase;
        color: #FDE68A;
        background: rgba(212, 175, 55, 0.15);
        border: 1px solid rgba(212, 175, 55, 0.3);
        padding: 0.3rem 0.7rem;
        border-radius: 999px;
        margin-bottom: 0.75rem;
      }
      .mc-req-det-title {
        font-family: 'Playfair Display', Georgia, serif;
        font-size: 1.85rem; font-weight: 800;
        color: white;
        letter-spacing: -0.02em;
        line-height: 1.15;
        margin-bottom: 0.75rem;
      }
      @media (min-width: 768px) { .mc-req-det-title { font-size: 2.15rem; } }
      @media (max-width: 640px) { .mc-req-det-title { font-size: 1.4rem; } }

      .mc-req-det-meta {
        display: flex; flex-wrap: wrap;
        gap: 0.65rem 1rem;
        margin-bottom: 0.5rem;
      }
      .mc-req-det-meta-item {
        display: inline-flex; align-items: center; gap: 0.35rem;
        font-size: 0.8rem;
        color: rgba(255,255,255,0.8);
        font-weight: 500;
      }
      .mc-req-det-meta-item.accent { color: #FDE68A; font-weight: 600; }
      .mc-req-det-meta-item svg { color: #D4AF37; flex-shrink: 0; }

      .mc-req-det-urgent {
        display: inline-block;
        font-size: 0.62rem; font-weight: 800;
        letter-spacing: 0.08em;
        background: rgba(239,68,68,0.25);
        border: 1px solid rgba(239,68,68,0.5);
        color: #FCA5A5;
        padding: 0.25rem 0.6rem;
        border-radius: 6px;
      }

      .mc-req-det-hero-status {
        flex-shrink: 0;
        padding: 0.4rem 0.9rem;
        background: rgba(255,255,255,0.1);
        border: 1px solid rgba(255,255,255,0.2);
        border-radius: 999px;
        backdrop-filter: blur(10px);
      }
      .mc-req-det-hero-status .mc-rsb {
        background: transparent !important;
        border: none !important;
        color: white !important;
        padding: 0 !important;
      }

      /* STATS */
      .mc-req-det-stats {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 0.75rem;
      }
      @media (max-width: 640px) {
        .mc-req-det-stats { grid-template-columns: 1fr; }
      }
      .mc-req-det-stat {
        display: flex; align-items: center; gap: 0.75rem;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 1rem 1.15rem;
        transition: all 0.25s cubic-bezier(0.34,1.56,0.64,1);
      }
      .mc-req-det-stat:hover {
        transform: translateY(-2px);
        border-color: color-mix(in srgb, var(--gold) 40%, var(--border));
        box-shadow: 0 8px 20px -8px rgba(0,0,0,0.1);
      }
      .mc-req-det-stat-icon {
        width: 42px; height: 42px;
        border-radius: 11px;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0;
        transition: transform 0.3s;
      }
      .mc-req-det-stat:hover .mc-req-det-stat-icon {
        transform: scale(1.08) rotate(-4deg);
      }
      .mc-req-det-stat-body { min-width: 0; flex: 1; }
      .mc-req-det-stat-val {
        font-family: 'Playfair Display', Georgia, serif;
        font-size: 1.5rem; font-weight: 800;
        color: var(--text-main);
        line-height: 1.1;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .mc-req-det-stat-lbl {
        font-size: 0.7rem; font-weight: 600;
        color: var(--text-muted);
        text-transform: uppercase;
        letter-spacing: 0.04em;
        margin-top: 3px;
      }

      /* CARD */
      .mc-req-det-card {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 18px;
        padding: 1.5rem;
        box-shadow: 0 1px 3px rgba(0,0,0,0.03);
      }
      .mc-req-det-card-head {
        display: flex; justify-content: space-between; align-items: flex-start;
        gap: 1rem;
        margin-bottom: 1.25rem;
      }
      .mc-req-det-card-title {
        display: flex; align-items: center; gap: 0.5rem;
        font-family: 'Playfair Display', Georgia, serif;
        font-size: 1.05rem; font-weight: 700;
        color: var(--text-main);
        margin: 0 0 0.25rem 0;
      }
      .mc-req-det-card-title svg { color: var(--gold); flex-shrink: 0; }
      .mc-req-det-card-sub {
        font-size: 0.78rem;
        color: var(--text-muted);
        margin: 0;
      }

      /* ITEMS */
      .mc-req-det-items {
        display: flex; flex-direction: column;
        gap: 0.65rem;
      }
      .mc-req-det-item {
        display: flex; align-items: center;
        gap: 0.9rem;
        padding: 0.85rem 1rem;
        background: var(--background);
        border: 1px solid var(--border);
        border-radius: 12px;
        transition: all 0.2s;
      }
      .mc-req-det-item:hover {
        border-color: color-mix(in srgb, var(--gold) 40%, var(--border));
        background: var(--surface);
        transform: translateX(2px);
      }
      .mc-req-det-item-num {
        width: 34px; height: 34px;
        border-radius: 10px;
        background: var(--gold-soft, rgba(212,175,55,0.12));
        color: var(--gold, #D4AF37);
        border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
        display: flex; align-items: center; justify-content: center;
        font-size: 0.85rem; font-weight: 800;
        font-variant-numeric: tabular-nums;
        flex-shrink: 0;
      }
      .mc-req-det-item-body { flex: 1; min-width: 0; }
      .mc-req-det-item-name {
        font-weight: 700;
        font-size: 0.92rem;
        color: var(--text-main);
        display: flex; align-items: center; gap: 0.4rem;
        flex-wrap: wrap;
      }
      .mc-req-det-item-manual {
        font-size: 0.6rem; font-weight: 700;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        background: var(--background);
        color: var(--text-muted);
        border: 1px solid var(--border);
        padding: 0.1rem 0.45rem;
        border-radius: 4px;
      }
      .mc-req-det-item-notes {
        font-size: 0.75rem;
        color: var(--text-muted);
        margin-top: 3px;
        font-style: italic;
      }
      .mc-req-det-item-qty {
        display: flex; align-items: baseline;
        gap: 0.25rem;
        flex-shrink: 0;
        padding: 0.35rem 0.75rem;
        background: var(--gold-soft, rgba(212,175,55,0.12));
        border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent);
        border-radius: 8px;
      }
      .mc-req-det-qty-num {
        font-family: 'Playfair Display', Georgia, serif;
        font-size: 1.15rem; font-weight: 800;
        color: var(--gold, #D4AF37);
        font-variant-numeric: tabular-nums;
        line-height: 1;
      }
      .mc-req-det-qty-unit {
        font-size: 0.68rem; font-weight: 600;
        color: var(--text-muted);
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      /* NOTES */
      .mc-req-det-notes-card {
        border-left: 3px solid var(--gold);
      }
      .mc-req-det-notes-text {
        font-size: 0.92rem;
        color: var(--text-main);
        line-height: 1.65;
        margin: 0;
        white-space: pre-wrap;
      }

      /* TIMELINE */
      .mc-req-det-timeline {
        display: flex; flex-direction: column;
        gap: 1rem;
        position: relative;
      }
      .mc-req-det-step {
        display: flex; gap: 1rem;
        position: relative;
        align-items: flex-start;
      }
      .mc-req-det-step-marker {
        position: relative;
        flex-shrink: 0;
      }
      .mc-req-det-step-icon {
        width: 36px; height: 36px;
        border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
        background: var(--background);
        border: 2px solid var(--border);
        color: var(--text-muted);
        transition: all 0.3s;
        z-index: 2;
        position: relative;
      }
      .mc-req-det-step.is-done.tone-gold .mc-req-det-step-icon {
        background: linear-gradient(135deg, #D4AF37 0%, #B45309 100%);
        border-color: #D4AF37;
        color: white;
        box-shadow: 0 4px 12px -2px rgba(212,175,55,0.4);
      }
      .mc-req-det-step.is-done.tone-blue .mc-req-det-step-icon {
        background: linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%);
        border-color: #3B82F6;
        color: white;
        box-shadow: 0 4px 12px -2px rgba(59,130,246,0.4);
      }
      .mc-req-det-step.is-done.tone-green .mc-req-det-step-icon {
        background: linear-gradient(135deg, #10B981 0%, #047857 100%);
        border-color: #10B981;
        color: white;
        box-shadow: 0 4px 12px -2px rgba(16,185,129,0.4);
      }
      .mc-req-det-step.is-done.tone-red .mc-req-det-step-icon {
        background: linear-gradient(135deg, #EF4444 0%, #B91C1C 100%);
        border-color: #EF4444;
        color: white;
        box-shadow: 0 4px 12px -2px rgba(239,68,68,0.4);
      }
      .mc-req-det-step::before {
        content: '';
        position: absolute;
        left: 17px; top: 36px;
        width: 2px;
        height: calc(100% + 1rem - 36px);
        background: var(--border);
        z-index: 1;
      }
      .mc-req-det-step:last-child::before { display: none; }
      .mc-req-det-step.is-done::before {
        background: color-mix(in srgb, var(--gold) 40%, var(--border));
      }

      .mc-req-det-step-body {
        flex: 1; min-width: 0;
        padding-bottom: 0.25rem;
      }
      .mc-req-det-step-title {
        font-size: 0.92rem;
        font-weight: 700;
        color: var(--text-main);
        margin-bottom: 0.25rem;
      }
      .mc-req-det-step:not(.is-done) .mc-req-det-step-title {
        color: var(--text-muted);
      }
      .mc-req-det-step-by,
      .mc-req-det-step-at {
        display: inline-flex; align-items: center; gap: 0.3rem;
        font-size: 0.75rem;
        color: var(--text-muted);
        margin-right: 0.75rem;
      }
      .mc-req-det-step-by svg,
      .mc-req-det-step-at svg { opacity: 0.7; flex-shrink: 0; }
      .mc-req-det-step-note {
        margin-top: 0.35rem;
        font-size: 0.78rem;
        font-style: italic;
        color: #059669;
        font-weight: 600;
        background: rgba(16,185,129,0.08);
        border: 1px solid rgba(16,185,129,0.2);
        padding: 0.4rem 0.7rem;
        border-radius: 8px;
        display: inline-block;
      }
      .mc-req-det-step.tone-red .mc-req-det-step-note {
        color: #DC2626;
        background: rgba(239,68,68,0.08);
        border-color: rgba(239,68,68,0.2);
      }

      /* EMPTY TAB */
      .mc-req-det-empty-tab {
        display: flex; flex-direction: column;
        align-items: center; justify-content: center;
        gap: 0.5rem;
        padding: 2.5rem 1rem;
        text-align: center;
        color: var(--text-muted);
        font-size: 0.85rem;
        border: 1.5px dashed var(--border);
        border-radius: 12px;
      }
      .mc-req-det-empty-tab svg { opacity: 0.4; }

      /* FOOTER */
      .mc-req-det-footer {
        display: flex; align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        flex-wrap: wrap;
      }
      .mc-req-det-footer-info {
        display: inline-flex; align-items: center; gap: 0.4rem;
        font-size: 0.78rem;
        color: var(--text-muted);
        background: var(--background);
        border: 1px solid var(--border);
        padding: 0.5rem 0.85rem;
        border-radius: 10px;
      }
      .mc-req-det-btn-ghost, .mc-req-det-btn-primary {
        display: inline-flex; align-items: center; justify-content: center;
        gap: 0.4rem;
        padding: 0.65rem 1.15rem;
        border-radius: 10px;
        font-size: 0.82rem; font-weight: 700;
        text-decoration: none;
        cursor: pointer; transition: all 0.25s;
        font-family: inherit;
        border: 1.5px solid transparent;
      }
      .mc-req-det-btn-ghost {
        background: var(--surface);
        border-color: var(--border);
        color: var(--text-main);
      }
      .mc-req-det-btn-ghost:hover {
        border-color: var(--gold);
        color: var(--gold);
        background: var(--gold-soft);
        transform: translateY(-1px);
      }
      .mc-req-det-btn-primary {
        background: linear-gradient(135deg, var(--gold) 0%, var(--maroon-light) 100%);
        color: white;
        box-shadow: 0 4px 16px -4px color-mix(in srgb, var(--gold) 50%, transparent);
      }
      .mc-req-det-btn-primary:hover {
        transform: translateY(-2px);
        box-shadow: 0 12px 28px -6px color-mix(in srgb, var(--gold) 60%, transparent);
        filter: brightness(1.05);
      }
      .mc-req-det-btn-primary svg { color: white; }

      /* EMPTY STATE */
      .mc-req-det-empty {
        padding: 4rem 1.5rem;
        text-align: center;
        display: flex; flex-direction: column;
        align-items: center;
        gap: 0.75rem;
        min-height: 60vh;
        justify-content: center;
      }
      .mc-req-det-empty-icon {
        width: 96px; height: 96px;
        border-radius: 50%;
        background: var(--gold-soft);
        border: 1px solid color-mix(in srgb, var(--gold) 40%, transparent);
        color: var(--gold);
        display: flex; align-items: center; justify-content: center;
        margin-bottom: 0.75rem;
        animation: mc-req-det-icon-float 3s ease-in-out infinite;
      }
      .mc-req-det-empty-icon.danger {
        background: rgba(239,68,68,0.12);
        border-color: rgba(239,68,68,0.3);
        color: #EF4444;
      }
      @keyframes mc-req-det-icon-float {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-6px); }
      }
      .mc-req-det-empty-title {
        font-family: 'Playfair Display', Georgia, serif;
        font-size: 1.5rem; font-weight: 800;
        color: var(--text-main);
        letter-spacing: -0.02em;
      }
      .mc-req-det-empty-sub {
        font-size: 0.88rem;
        color: var(--text-muted);
        max-width: 420px;
        line-height: 1.6;
      }

      /* SKELETON */
      .mc-req-det-skel-breadcrumb {
        height: 32px; width: 280px;
        background: var(--border);
        border-radius: 8px;
        animation: mc-req-det-pulse 1.6s ease-in-out infinite;
      }
      .mc-req-det-skel-hero {
        height: 200px;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 22px;
        animation: mc-req-det-pulse 1.6s ease-in-out infinite;
      }
      .mc-req-det-skel-card {
        height: 220px;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 18px;
        animation: mc-req-det-pulse 1.6s ease-in-out infinite;
      }
      @keyframes mc-req-det-pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }

      @media (max-width: 640px) {
        .mc-req-det-hero-inner { padding: 1.5rem; }
        .mc-req-det-card { padding: 1.15rem; }
        .mc-req-det-item { padding: 0.75rem; gap: 0.65rem; }
        .mc-req-det-item-num { width: 28px; height: 28px; font-size: 0.75rem; }
        .mc-req-det-item-qty { padding: 0.25rem 0.55rem; }
        .mc-req-det-qty-num { font-size: 0.95rem; }
        .mc-req-det-card-title { font-size: 0.95rem; }
      }
    `}</style>
  );
}