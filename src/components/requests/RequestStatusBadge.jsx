const CONFIG = {
  pending:   { label: "Menunggu Wakasek",      cls: "mc-rsb-pending" },
  forwarded: { label: "Diteruskan ke Kepsek",  cls: "mc-rsb-forwarded" },
  approved:  { label: "Disetujui Kepsek",      cls: "mc-rsb-approved" },
  rejected:  { label: "Ditolak",               cls: "mc-rsb-rejected" },
  completed: { label: "Selesai",               cls: "mc-rsb-completed" },
};

export default function RequestStatusBadge({ status }) {
  const c = CONFIG[status] || CONFIG.pending;
  return (
    <>
      <span className={`mc-rsb ${c.cls}`}>
        <span className="mc-rsb-dot" />
        {c.label}
      </span>
      <RequestStatusBadgeStyles />
    </>
  );
}

function RequestStatusBadgeStyles() {
  return (
    <style>{`
      .mc-rsb {
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        padding: 0.28rem 0.65rem;
        border-radius: 999px;
        border: 1px solid;
        font-size: 0.7rem;
        font-weight: 700;
        white-space: nowrap;
        letter-spacing: 0.02em;
      }
      .mc-rsb-dot {
        width: 6px; height: 6px;
        border-radius: 50%;
        background: currentColor;
      }
      .mc-rsb-pending {
        background: rgba(245, 158, 11, 0.12);
        color: #D97706;
        border-color: rgba(245, 158, 11, 0.3);
      }
      .mc-rsb-forwarded {
        background: rgba(59, 130, 246, 0.12);
        color: #2563EB;
        border-color: rgba(59, 130, 246, 0.3);
      }
      .mc-rsb-approved {
        background: rgba(16, 185, 129, 0.12);
        color: #059669;
        border-color: rgba(16, 185, 129, 0.3);
      }
      .mc-rsb-rejected {
        background: rgba(239, 68, 68, 0.12);
        color: #DC2626;
        border-color: rgba(239, 68, 68, 0.3);
      }
      .mc-rsb-completed {
        background: rgba(107, 114, 128, 0.12);
        color: #4B5563;
        border-color: rgba(107, 114, 128, 0.3);
      }
      .dark .mc-rsb-pending { color: #FBBF24; }
      .dark .mc-rsb-forwarded { color: #60A5FA; }
      .dark .mc-rsb-approved { color: #34D399; }
      .dark .mc-rsb-rejected { color: #F87171; }
      .dark .mc-rsb-completed { color: #9CA3AF; }
    `}</style>
  );
}