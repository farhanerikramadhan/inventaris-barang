import { useEffect, useState, useMemo } from "react";
import {
  Users as UsersIcon, Shield, CheckCircle2, XCircle, Lock,
  Sparkles, Search, X, ShieldCheck, User,
  Filter, ShieldAlert, Hash,
  ChevronDown, UserX, UserCheck, ArrowUpRight,
  Trash2, Key, Plus, Eye, EyeOff, GraduationCap, Briefcase, Crown, Code2
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { logActivity } from "../utils/logActivity";
import { useAuthStore, ROLES } from "../stores/authStore";

/* ── Meta role ── */
const roleMeta = {
  guru: {
    label: "Guru",
    color: "#0EA5E9",
    bg: "rgba(14,165,233,0.1)",
    border: "rgba(14,165,233,0.3)",
    icon: GraduationCap,
    desc: "Pengaju permintaan barang",
  },
  wakasek: {
    label: "Wakasek",
    color: "#D97706",
    bg: "rgba(217,119,6,0.1)",
    border: "rgba(217,119,6,0.3)",
    icon: Briefcase,
    desc: "Verifikasi & kelola inventaris",
  },
  kepsek: {
    label: "Kepsek",
    color: "#8B5CF6",
    bg: "rgba(139,92,246,0.1)",
    border: "rgba(139,92,246,0.3)",
    icon: Crown,
    desc: "Menyetujui permintaan",
  },
  developer: {
    label: "Developer",
    color: "#10B981",
    bg: "rgba(16,185,129,0.1)",
    border: "rgba(16,185,129,0.3)",
    icon: Code2,
    desc: "Akses penuh sistem",
  },
};

const AVATAR_COLORS = [
  { bg: "rgba(212,175,55,0.12)", color: "#D4AF37" },
  { bg: "rgba(16,185,129,0.12)", color: "#10B981" },
  { bg: "rgba(139,92,246,0.12)", color: "#8B5CF6" },
  { bg: "rgba(245,158,11,0.12)", color: "#F59E0B" },
  { bg: "rgba(236,72,153,0.12)", color: "#EC4899" },
  { bg: "rgba(6,182,212,0.12)",  color: "#06B6D4" },
];

function getAvatar(name = "") {
  const initials = name.trim().split(/\s+/).slice(0, 2)
    .map(w => w[0]?.toUpperCase() || "").join("") || "?";
  const hash = name.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return { initials, ...AVATAR_COLORS[hash % AVATAR_COLORS.length] };
}

const FILTERS = [
  { key: "all",       label: "Semua",     icon: Filter },
  { key: "guru",      label: "Guru",      icon: GraduationCap },
  { key: "wakasek",   label: "Wakasek",   icon: Briefcase },
  { key: "kepsek",    label: "Kepsek",    icon: Crown },
  { key: "developer", label: "Developer", icon: Code2 },
  { key: "inactive",  label: "Nonaktif",  icon: UserX },
];

const ASSIGNABLE_ROLES = [
  { value: "guru",    label: "Guru" },
  { value: "wakasek", label: "Wakasek" },
  { value: "kepsek",  label: "Kepsek" },
];

export default function Users() {
  const { user } = useAuthStore();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [updating, setUpdating] = useState(null);
  const [mounted, setMounted] = useState(false);

  // Modal States
  const [modalType, setModalType] = useState(null); // 'add', 'password', 'delete'
  const [selectedUser, setSelectedUser] = useState(null);
  const [formData, setFormData] = useState({ fullName: "", email: "", password: "", role: "guru" });
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 30);
    return () => clearTimeout(t);
  }, []);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at");
    setRows(data || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  // ── Change Role + LOG ──
  const changeRole = async (row, role) => {
    if (row.role === ROLES.DEVELOPER) return alert("Role Developer terkunci!");
    if (row.id === user?.id) return alert("Anda tidak bisa mengubah role sendiri!");

    setUpdating(row.id);
    const { error } = await supabase
      .from("profiles")
      .update({ role })
      .eq("id", row.id);

    if (error) {
      setUpdating(null);
      return alert(error.message);
    }

    await logActivity({
      action: "update_user_role",
      entity: "profiles",
      entityId: row.id,
      detail: { name: row.full_name, from_role: row.role, to_role: role },
    });

    await load();
    setUpdating(null);
  };

  // ── Toggle Active + LOG ──
  const toggleActive = async (row) => {
    if (row.role === ROLES.DEVELOPER) return alert("Akun Developer terkunci dan tidak bisa dinonaktifkan!");
    if (row.id === user?.id) return alert("Anda tidak bisa menonaktifkan akun sendiri!");

    const newStatus = !row.is_active;
    setUpdating(row.id);
    const { error } = await supabase
      .from("profiles")
      .update({ is_active: newStatus })
      .eq("id", row.id);

    if (error) {
      setUpdating(null);
      return alert(error.message);
    }

    await logActivity({
      action: newStatus ? "activate_user" : "deactivate_user",
      entity: "profiles",
      entityId: row.id,
      detail: { name: row.full_name },
    });

    await load();
    setUpdating(null);
  };

  // ── Submit Add User ──
  const handleAddUser = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg("");

    try {
      // 1. Buat user di auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: { data: { full_name: formData.fullName } }
      });

      if (authError) throw authError;

      if (authData.user) {
        // 2. Update role & status aktif (trigger defaultnya guru & inactive)
        const { error: profileError } = await supabase
          .from("profiles")
          .update({ role: formData.role, is_active: true })
          .eq("id", authData.user.id);

        if (profileError) throw profileError;

        await logActivity({
          action: "create_user",
          entity: "profiles",
          entityId: authData.user.id,
          detail: { name: formData.fullName, email: formData.email, role: formData.role },
        });
      }

      setModalType(null);
      setFormData({ fullName: "", email: "", password: "", role: "guru" });
      await load();
    } catch (err) {
      setErrorMsg(err.message || "Gagal menambahkan user.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Submit Edit Password ──
  const handleEditPassword = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg("");

    try {
      const { error } = await supabase.rpc("admin_update_password", {
        target_user_id: selectedUser.id,
        new_password: formData.password,
      });

      if (error) throw error;

      await logActivity({
        action: "update_user_password",
        entity: "profiles",
        entityId: selectedUser.id,
        detail: { name: selectedUser.full_name },
      });

      setModalType(null);
      setFormData({ ...formData, password: "" });
      alert("Password berhasil diubah!");
    } catch (err) {
      setErrorMsg(err.message || "Gagal mengubah password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Submit Delete User ──
  const handleDeleteUser = async () => {
    setIsSubmitting(true);
    setErrorMsg("");

    try {
      const { error } = await supabase.rpc("admin_delete_user", {
        target_user_id: selectedUser.id,
      });

      if (error) throw error;

      await logActivity({
        action: "delete_user",
        entity: "profiles",
        entityId: selectedUser.id,
        detail: { name: selectedUser.full_name },
      });

      setModalType(null);
      await load();
    } catch (err) {
      setErrorMsg(err.message || "Gagal menghapus user.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Filter ──
  const filtered = useMemo(() => {
    return rows.filter(row => {
      if (filterRole === "inactive") {
        if (row.is_active || row.role === ROLES.DEVELOPER) return false;
      } else if (filterRole !== "all") {
        if (row.role !== filterRole) return false;
      }
      if (search) {
        const q = search.toLowerCase();
        return (
          (row.full_name || "").toLowerCase().includes(q) ||
          (row.id || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rows, search, filterRole]);

  // ── Statistik ──
  const stats = useMemo(() => {
    return {
      total: rows.length,
      guru: rows.filter(r => r.role === ROLES.GURU).length,
      wakasek: rows.filter(r => r.role === ROLES.WAKASEK).length,
      kepsek: rows.filter(r => r.role === ROLES.KEPSEK).length,
      developer: rows.filter(r => r.role === ROLES.DEVELOPER).length,
      inactive: rows.filter(r => !r.is_active && r.role !== ROLES.DEVELOPER).length,
    };
  }, [rows]);

  return (
    <div className={`mc-users ${mounted ? "is-mounted" : ""}`}>
      <UsersStyles />

      {/* ============ HEADER ============ */}
      <div className="mc-head">
        <div className="mc-head-text">
          <div className="mc-eyebrow">
            <Sparkles size={12} /> Manajemen Akses
          </div>
          <h1 className="mc-title">
            <span className="mc-title-icon"><UsersIcon size={22} /></span>
            Manajemen User
          </h1>
          <p className="mc-sub">Kelola role dan status aktif pengguna sistem.</p>
        </div>
        <button
          className="mc-btn-primary"
          onClick={() => { setModalType("add"); setErrorMsg(""); }}
          style={{ alignSelf: "flex-start" }}
        >
          <Plus size={16} /> Tambah User
        </button>
      </div>

      {/* ============ STAT SUMMARY ============ */}
      <div className="mc-stat-row">
        {[
          { label: "Total User", value: stats.total,     icon: UsersIcon,       color: "#D4AF37" },
          { label: "Guru",       value: stats.guru,      icon: GraduationCap,   color: "#0EA5E9" },
          { label: "Wakasek",    value: stats.wakasek,   icon: Briefcase,       color: "#D97706" },
          { label: "Kepsek",     value: stats.kepsek,    icon: Crown,           color: "#8B5CF6" },
        ].map((s, i) => (
          <div key={s.label} className="mc-stat-item" style={{ animationDelay: `${i * 0.06}s`, "--stat-accent": s.color }}>
            <span className="mc-stat-item-icon" style={{ background: `${s.color}15`, color: s.color }}>
              <s.icon size={14} />
            </span>
            <div className="mc-stat-item-body">
              <p className="mc-stat-item-val">{s.value}</p>
              <p className="mc-stat-item-lbl">{s.label}</p>
            </div>
            <ArrowUpRight size={12} className="mc-stat-arrow" />
          </div>
        ))}
      </div>

      {/* ============ TOOLBAR ============ */}
      <div className="mc-toolbar">
        <div className="mc-search-wrap">
          <Search size={18} className="mc-search-icon" />
          <input
            type="text"
            placeholder="Cari nama atau ID user..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="mc-search-input"
          />
          {search && (
            <button onClick={() => setSearch("")} className="mc-search-clear" aria-label="Clear">
              <X size={14} />
            </button>
          )}
        </div>
        <div className="mc-filter-chips">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilterRole(f.key)}
              className={`mc-chip ${filterRole === f.key ? "is-active" : ""}`}
            >
              <f.icon size={12} />
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* ============ TABEL ============ */}
      <div className="mc-table-card">
        {loading ? (
          <div className="mc-skeleton">
            <div className="mc-skel-head" />
            {[...Array(4)].map((_, i) => (
              <div key={i} className="mc-skel-row" style={{ animationDelay: `${i * 0.08}s` }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mc-empty">
            <div className="mc-empty-glow" />
            <div className="mc-empty-icon">
              {search || filterRole !== "all" ? <Search size={32} /> : <UsersIcon size={32} />}
            </div>
            <h3 className="mc-empty-title">
              {search || filterRole !== "all" ? "Tidak ada hasil" : "Belum ada user"}
            </h3>
            <p className="mc-empty-sub">
              {search || filterRole !== "all"
                ? "Coba ubah kata kunci atau filter."
                : "User baru harus dibuat melalui tombol Tambah User."}
            </p>
          </div>
        ) : (
          <div className="mc-table-scroll">
            <table className="mc-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const isDeveloper = row.role === ROLES.DEVELOPER;
                  const isSelf = user?.id === row.id;
                  const isUpdating = updating === row.id;
                  const avatar = getAvatar(row.full_name || "");
                  const meta = roleMeta[row.role] || roleMeta.guru;
                  const RoleIcon = meta.icon;
                  const isActive = row.is_active || isDeveloper;

                  return (
                    <tr key={row.id} className={isUpdating ? "is-updating" : ""}>
                      <td>
                        <div className="mc-user-cell">
                          <div className="mc-avatar" style={{ background: avatar.bg, color: avatar.color }}>
                            {avatar.initials}
                          </div>
                          <div className="mc-user-info">
                            <p className="mc-user-name">
                              {row.full_name || "Tanpa Nama"}
                              {isSelf && <span className="mc-badge-self">Anda</span>}
                            </p>
                            <p className="mc-user-id">
                              <Hash size={10} /> {row.id.slice(0, 8)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="mc-role-cell">
                          {isDeveloper ? (
                            <span className="mc-role-badge" style={{ background: meta.bg, color: meta.color, borderColor: meta.border }}>
                              <RoleIcon size={12} />
                              {meta.label}
                              <Lock size={10} className="mc-lock-icon" />
                            </span>
                          ) : (
                            <div className="mc-role-select-wrap">
                              <select
                                value={row.role}
                                onChange={(e) => changeRole(row, e.target.value)}
                                disabled={isUpdating || isSelf}
                                className="mc-role-select"
                                style={{ background: meta.bg, color: meta.color, borderColor: meta.border }}
                              >
                                {ASSIGNABLE_ROLES.map(r => (
                                  <option key={r.value} value={r.value}>{r.label}</option>
                                ))}
                              </select>
                              <ChevronDown size={12} className="mc-role-arrow" />
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className={`mc-status-pill ${isActive ? "active" : "inactive"}`}>
                          {isActive ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                          {isActive ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="mc-action-group">
                          {isDeveloper ? (
                            <span className="mc-action-locked"><Lock size={12} /> Terkunci</span>
                          ) : isSelf ? (
                            <span className="mc-action-self">Anda</span>
                          ) : (
                            <>
                              <button
                                onClick={() => { setSelectedUser(row); setModalType("password"); setErrorMsg(""); setFormData({ ...formData, password: "" }); }}
                                className="mc-icon-btn"
                                title="Edit Password"
                              >
                                <Key size={14} />
                              </button>
                              <button
                                onClick={() => toggleActive(row)}
                                disabled={isUpdating}
                                className={`mc-action-btn ${row.is_active ? "danger" : "success"}`}
                              >
                                {isUpdating ? <span className="mc-btn-spinner" /> : row.is_active ? <><UserX size={13} /> Nonaktifkan</> : <><UserCheck size={13} /> Aktifkan</>}
                              </button>
                              <button
                                onClick={() => { setSelectedUser(row); setModalType("delete"); setErrorMsg(""); }}
                                className="mc-icon-btn danger"
                                title="Hapus User"
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ============ MODALS ============ */}
      {modalType && (
        <div className="mc-modal-overlay">
          <div className="mc-modal">
            <div className="mc-modal-header">
              <h2 className="mc-modal-title">
                {modalType === "add" && "Tambah User Baru"}
                {modalType === "password" && "Ubah Password"}
                {modalType === "delete" && "Hapus User"}
              </h2>
              <button onClick={() => setModalType(null)} className="mc-modal-close">
                <X size={18} />
              </button>
            </div>

            {errorMsg && <div className="mc-modal-error">{errorMsg}</div>}

            {modalType === "add" && (
              <form onSubmit={handleAddUser} className="mc-modal-body">
                <div className="mc-form-group">
                  <label>Nama Lengkap</label>
                  <input type="text" required value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} />
                </div>
                <div className="mc-form-group">
                  <label>Email</label>
                  <input type="email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                </div>
                <div className="mc-form-group">
                  <label>Password</label>
                  <div className="mc-pw-wrap">
                    <input type={showPassword ? "text" : "password"} required value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="mc-pw-toggle">
                      {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
                <div className="mc-form-group">
                  <label>Role</label>
                  <select value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})}>
                    {ASSIGNABLE_ROLES.map(r => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                </div>
                <div className="mc-modal-footer">
                  <button type="button" onClick={() => setModalType(null)} className="mc-btn-secondary">Batal</button>
                  <button type="submit" disabled={isSubmitting} className="mc-btn-primary">
                    {isSubmitting ? "Menyimpan..." : "Simpan User"}
                  </button>
                </div>
              </form>
            )}

            {modalType === "password" && (
              <form onSubmit={handleEditPassword} className="mc-modal-body">
                <p className="mc-modal-desc">Ubah password untuk <strong>{selectedUser?.full_name}</strong></p>
                <div className="mc-form-group">
                  <label>Password Baru</label>
                  <div className="mc-pw-wrap">
                    <input type={showPassword ? "text" : "password"} required value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} placeholder="Minimal 6 karakter" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="mc-pw-toggle">
                      {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
                <div className="mc-modal-footer">
                  <button type="button" onClick={() => setModalType(null)} className="mc-btn-secondary">Batal</button>
                  <button type="submit" disabled={isSubmitting} className="mc-btn-primary">
                    {isSubmitting ? "Menyimpan..." : "Ubah Password"}
                  </button>
                </div>
              </form>
            )}

            {modalType === "delete" && (
              <div className="mc-modal-body">
                <p className="mc-modal-desc">
                  Apakah Anda yakin ingin menghapus user <strong>{selectedUser?.full_name}</strong>?
                  Tindakan ini tidak dapat dibatalkan.
                </p>
                <div className="mc-modal-footer">
                  <button type="button" onClick={() => setModalType(null)} className="mc-btn-secondary">Batal</button>
                  <button onClick={handleDeleteUser} disabled={isSubmitting} className="mc-btn-danger">
                    {isSubmitting ? "Menghapus..." : "Ya, Hapus"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============ INFO PANEL ============ */}
      <div className="mc-info-panel">
        <div className="mc-info-icon"><Shield size={18} /></div>
        <div className="mc-info-body">
          <p className="mc-info-title">Catatan Penting</p>
          <ul className="mc-info-list">
            <li>User baru yang ditambahkan lewat tombol <strong>Tambah User</strong> akan otomatis aktif.</li>
            <li>Akun <strong>Developer</strong> terkunci penuh — role, status, dan password tidak dapat diubah dari sini.</li>
            <li>Anda tidak dapat mengubah role atau menonaktifkan <strong>akun sendiri</strong>.</li>
            <li>Role <strong>Developer</strong> tidak dapat di-assign lewat UI. Hubungi developer lewat SQL/dashboard Supabase bila perlu menambah developer baru.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   Styles — Tema Landing (Gold/Maroon/Navy)
============================================================ */
function UsersStyles() {
  return (
    <style>{`
      .mc-users {
        width: 100%; max-width: 100%; display: flex; flex-direction: column; gap: 1.25rem; padding-bottom: 2.5rem; position: relative;
      }
      .mc-users > * {
        opacity: 0; transform: translateY(14px); transition: opacity 0.5s var(--ease-out, cubic-bezier(0.16,1,0.3,1)), transform 0.5s var(--ease-out, cubic-bezier(0.16,1,0.3,1));
      }
      .mc-users.is-mounted > * { opacity: 1; transform: translateY(0); }
      .mc-users.is-mounted > *:nth-child(1) { transition-delay: 0s; }
      .mc-users.is-mounted > *:nth-child(2) { transition-delay: 0.08s; }
      .mc-users.is-mounted > *:nth-child(3) { transition-delay: 0.16s; }
      .mc-users.is-mounted > *:nth-child(4) { transition-delay: 0.24s; }

      .mc-head { display: flex; justify-content: space-between; align-items: flex-start; flex-direction: column; gap: 1rem; }
      @media(min-width: 768px) { .mc-head { flex-direction: row; align-items: center; } }
      .mc-head-text { flex: 1; min-width: 0; }
      .mc-eyebrow {
        display: inline-flex; align-items: center; gap: 0.35rem; font-size: 0.7rem; font-weight: 700; color: var(--gold); background: var(--gold-soft); border: 1px solid color-mix(in srgb, var(--gold) 40%, transparent); padding: 0.3rem 0.7rem; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 0.6rem;
      }
      .mc-eyebrow svg { animation: eyebrow-spin 4s linear infinite; }
      @keyframes eyebrow-spin { to { transform: rotate(360deg); } }

      .mc-title { display: flex; align-items: center; gap: 0.75rem; font-family: 'Playfair Display', Georgia, serif; font-size: 1.85rem; font-weight: 800; color: var(--text-main); letter-spacing: -0.02em; margin-bottom: 0.35rem; }
      .mc-title-icon {
        width: 44px; height: 44px; border-radius: 12px; background: linear-gradient(135deg, var(--gold) 0%, var(--maroon-light) 100%); border: 1px solid color-mix(in srgb, var(--gold) 40%, transparent); color: #fff; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 4px 16px -4px color-mix(in srgb, var(--gold) 40%, transparent); position: relative; overflow: hidden; transition: transform 0.3s var(--ease-spring, cubic-bezier(0.34,1.56,0.64,1));
      }
      .mc-title-icon::before {
        content: ''; position: absolute; inset: 0; background: linear-gradient(135deg, transparent, rgba(255,255,255,.4), transparent); transform: translateX(-100%); animation: icon-shimmer 3s ease-in-out infinite;
      }
      @keyframes icon-shimmer { 0%, 100% { transform: translateX(-100%); } 50% { transform: translateX(100%); } }
      .mc-users:hover .mc-title-icon { transform: scale(1.06) rotate(-4deg); }
      .mc-sub { font-size: 0.88rem; color: var(--text-muted); margin-left: 3.4rem; }
      @media (max-width: 640px) { .mc-title { font-size: 1.5rem; } .mc-title-icon { width: 36px; height: 36px; } .mc-sub { margin-left: 0; } }

      .mc-btn-primary { display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.6rem 1rem; border-radius: 10px; font-size: 0.82rem; font-weight: 700; text-decoration: none; border: 1.5px solid transparent; cursor: pointer; transition: all 0.25s; white-space: nowrap; font-family: inherit; background: linear-gradient(135deg, var(--gold) 0%, var(--maroon-light) 100%); color: white; box-shadow: 0 4px 16px -4px color-mix(in srgb, var(--gold) 50%, transparent); position: relative; overflow: hidden; }
      .mc-btn-primary svg { color: white !important; stroke: white !important; }
      .mc-btn-primary:hover { transform: translateY(-2px); box-shadow: 0 12px 28px -6px color-mix(in srgb, var(--gold) 60%, transparent); filter: brightness(1.1); }

      .mc-btn-secondary { display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.6rem 1rem; border-radius: 10px; font-size: 0.82rem; font-weight: 700; border: 1.5px solid var(--border); cursor: pointer; transition: all 0.25s; font-family: inherit; background: var(--surface); color: var(--text-main); }
      .mc-btn-secondary:hover { background: var(--gold-soft); border-color: var(--gold); color: var(--gold); }

      .mc-btn-danger { display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.6rem 1rem; border-radius: 10px; font-size: 0.82rem; font-weight: 700; border: 1.5px solid rgba(239,68,68,0.3); cursor: pointer; transition: all 0.25s; font-family: inherit; background: var(--surface); color: #EF4444; }
      .mc-btn-danger:hover { background: rgba(239,68,68,0.08); border-color: #EF4444; transform: translateY(-1px); }

      .mc-stat-row { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.75rem; }
      @media (min-width: 640px) { .mc-stat-row { grid-template-columns: repeat(4, 1fr); } }
      .mc-stat-item {
        display: flex; align-items: center; gap: 0.65rem; background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 0.85rem 1rem; transition: all 0.25s; animation: stat-in 0.5s var(--ease-out) both; position: relative; overflow: hidden;
      }
      .mc-stat-item::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px; background: linear-gradient(90deg, transparent, var(--stat-accent, var(--gold)), transparent); opacity: 0; transition: opacity 0.3s; }
      .mc-stat-item:hover { border-color: color-mix(in srgb, var(--stat-accent, var(--gold)) 40%, var(--border)); transform: translateY(-2px); box-shadow: 0 8px 20px -8px rgba(0,0,0,0.12); }
      .mc-stat-item:hover::before { opacity: 1; }
      @keyframes stat-in { from { opacity: 0; transform: translateY(8px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
      .mc-stat-item-icon { width: 34px; height: 34px; border-radius: 9px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: transform 0.3s; }
      .mc-stat-item:hover .mc-stat-item-icon { transform: scale(1.1) rotate(-4deg); }
      .mc-stat-item-body { min-width: 0; flex: 1; }
      .mc-stat-item-val { font-family: 'Playfair Display', Georgia, serif; font-size: 1.15rem; font-weight: 800; color: var(--text-main); line-height: 1; font-variant-numeric: tabular-nums; }
      .mc-stat-item-lbl { font-size: 0.68rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.04em; margin-top: 3px; }
      .mc-stat-arrow { color: var(--text-muted); opacity: 0; transform: translateX(-4px); transition: all 0.3s; flex-shrink: 0; }
      .mc-stat-item:hover .mc-stat-arrow { opacity: 1; transform: translateX(0); color: var(--stat-accent, var(--gold)); }

      .mc-toolbar { display: flex; flex-direction: column; gap: 0.75rem; }
      @media (min-width: 768px) { .mc-toolbar { flex-direction: row; align-items: center; } }
      .mc-search-wrap { position: relative; flex: 1; }
      .mc-search-icon { position: absolute; left: 1rem; top: 50%; transform: translateY(-50%); color: var(--text-muted); pointer-events: none; transition: color 0.2s; }
      .mc-search-input { width: 100%; padding: 0.8rem 2.9rem 0.8rem 2.9rem; border-radius: 12px; border: 1.5px solid var(--border); background: var(--surface); color: var(--text-main); font-size: 0.9rem; font-family: inherit; transition: all 0.2s; }
      .mc-search-input:focus { outline: none; border-color: var(--gold); box-shadow: 0 0 0 3px color-mix(in srgb, var(--gold) 15%, transparent); }
      .mc-search-input:focus ~ .mc-search-icon { color: var(--gold); }
      .mc-search-input::placeholder { color: var(--text-muted); opacity: 0.6; }
      .mc-search-clear { position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%); background: var(--background); border: 1px solid var(--border); color: var(--text-muted); width: 24px; height: 24px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s; }
      .mc-search-clear:hover { background: var(--gold); color: white; border-color: var(--gold); transform: translateY(-50%) rotate(90deg); }

      .mc-filter-chips { display: flex; gap: 0.4rem; overflow-x: auto; padding-bottom: 2px; scrollbar-width: none; }
      .mc-filter-chips::-webkit-scrollbar { display: none; }
      .mc-chip { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.5rem 0.85rem; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--text-muted); font-size: 0.78rem; font-weight: 600; cursor: pointer; transition: all 0.25s; white-space: nowrap; flex-shrink: 0; }
      .mc-chip:hover { border-color: color-mix(in srgb, var(--gold) 50%, var(--border)); color: var(--text-main); }
      .mc-chip.is-active { background: linear-gradient(135deg, var(--gold) 0%, var(--maroon-light) 100%); color: white; border-color: transparent; box-shadow: 0 4px 12px -2px color-mix(in srgb, var(--gold) 50%, transparent); }

      .mc-table-card { background: var(--surface); border: 1px solid var(--border); border-radius: 18px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.03); }
      .mc-table-scroll { overflow-x: auto; }
      .mc-table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
      .mc-table thead { background: var(--background); border-bottom: 1px solid var(--border); }
      .mc-table th { padding: 0.85rem 1.25rem; text-align: left; font-size: 0.7rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.06em; white-space: nowrap; }
      .mc-table th.text-right { text-align: right; }
      .mc-table tbody tr { border-bottom: 1px solid var(--border); transition: background 0.15s; position: relative; }
      .mc-table tbody tr:last-child { border-bottom: none; }
      .mc-table tbody tr:hover { background: var(--gold-soft); }
      .mc-table tbody tr.is-updating { opacity: 0.6; pointer-events: none; }
      .mc-table td { padding: 0.85rem 1.25rem; vertical-align: middle; }
      .mc-table td.text-right { text-align: right; }

      .mc-user-cell { display: flex; align-items: center; gap: 0.75rem; min-width: 200px; }
      .mc-avatar { width: 42px; height: 42px; border-radius: 11px; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.85rem; flex-shrink: 0; letter-spacing: 0.02em; transition: transform 0.25s var(--ease-spring, cubic-bezier(0.34,1.56,0.64,1)); }
      .mc-table tbody tr:hover .mc-avatar { transform: scale(1.08) rotate(-6deg); }
      .mc-user-info { min-width: 0; }
      .mc-user-name { font-weight: 700; font-size: 0.88rem; color: var(--text-main); display: flex; align-items: center; gap: 0.4rem; margin-bottom: 2px; white-space: nowrap; }
      .mc-badge-self { font-size: 0.6rem; font-weight: 800; background: linear-gradient(135deg, var(--gold) 0%, var(--maroon-light) 100%); color: white; padding: 0.1rem 0.4rem; border-radius: 4px; letter-spacing: 0.04em; text-transform: uppercase; box-shadow: 0 2px 6px -2px color-mix(in srgb, var(--gold) 50%, transparent); }
      .mc-user-id { display: inline-flex; align-items: center; gap: 0.25rem; font-size: 0.7rem; color: var(--text-muted); font-family: 'JetBrains Mono', 'Courier New', monospace; }

      .mc-role-cell { display: flex; align-items: center; }
      .mc-role-badge { display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.35rem 0.7rem; border-radius: 8px; border: 1px solid; font-size: 0.75rem; font-weight: 700; white-space: nowrap; }
      .mc-lock-icon { opacity: 0.6; margin-left: 0.15rem; }
      .mc-role-select-wrap { position: relative; display: inline-flex; align-items: center; }
      .mc-role-select { appearance: none; padding: 0.35rem 1.75rem 0.35rem 0.7rem; border-radius: 8px; border: 1px solid; font-size: 0.75rem; font-weight: 700; font-family: inherit; cursor: pointer; transition: all 0.2s; background-color: transparent; }
      .mc-role-select:focus { outline: none; box-shadow: 0 0 0 3px color-mix(in srgb, var(--gold) 15%, transparent); }
      .mc-role-select:disabled { cursor: not-allowed; opacity: 0.7; }
      .mc-role-arrow { position: absolute; right: 0.6rem; pointer-events: none; opacity: 0.7; }

      .mc-status-pill { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.35rem 0.7rem; border-radius: 999px; border: 1px solid; font-size: 0.72rem; font-weight: 700; white-space: nowrap; }
      .mc-status-pill.active { background: rgba(16,185,129,0.1); color: #059669; border-color: rgba(16,185,129,0.3); }
      .mc-status-pill.inactive { background: rgba(239,68,68,0.1); color: #DC2626; border-color: rgba(239,68,68,0.3); }
      .dark .mc-status-pill.active { color: #34D399; }
      .dark .mc-status-pill.inactive { color: #F87171; }

      .mc-action-group { display: flex; gap: 0.4rem; justify-content: flex-end; align-items: center; }
      .mc-icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: 8px; border: 1px solid var(--border); background: var(--background); color: var(--text-muted); cursor: pointer; transition: all 0.2s; }
      .mc-icon-btn:hover { border-color: var(--gold); color: var(--gold); background: var(--gold-soft); transform: translateY(-1px); }
      .mc-icon-btn.danger:hover { border-color: #EF4444; color: #EF4444; background: rgba(239,68,68,0.08); }

      .mc-action-btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem; padding: 0.4rem 0.8rem; border-radius: 8px; font-size: 0.75rem; font-weight: 700; border: 1px solid; cursor: pointer; transition: all 0.25s; white-space: nowrap; background: transparent; font-family: inherit; position: relative; overflow: hidden; }
      .mc-action-btn.danger { color: #DC2626; border-color: rgba(239,68,68,0.3); }
      .mc-action-btn.danger:hover { background: rgba(239,68,68,0.08); border-color: #EF4444; transform: translateY(-1px); }
      .mc-action-btn.success { color: #059669; border-color: rgba(16,185,129,0.3); }
      .mc-action-btn.success:hover { background: rgba(16,185,129,0.08); border-color: #10B981; transform: translateY(-1px); }
      .mc-action-btn:disabled { opacity: 0.5; cursor: not-allowed; }
      .mc-action-locked, .mc-action-self { display: inline-flex; align-items: center; gap: 0.35rem; font-size: 0.72rem; font-weight: 600; color: var(--text-muted); }
      .mc-action-locked { font-style: italic; }
      .mc-action-self { background: var(--gold-soft); color: var(--gold); padding: 0.25rem 0.6rem; border-radius: 6px; font-weight: 700; border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent); }
      .mc-btn-spinner { width: 12px; height: 12px; border: 2px solid rgba(0,0,0,0.15); border-top-color: currentColor; border-radius: 50%; animation: spin 0.8s linear infinite; display: inline-block; }
      @keyframes spin { to { transform: rotate(360deg); } }

      /* ============ MODAL ============ */
      .mc-modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 1rem; animation: fade-in 0.2s ease; }
      @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
      .mc-modal { background: var(--surface); border: 1px solid var(--border); border-radius: 18px; width: 100%; max-width: 440px; box-shadow: 0 20px 40px -10px rgba(0,0,0,0.3); animation: slide-up 0.3s var(--ease-out); overflow: hidden; }
      @keyframes slide-up { from { opacity: 0; transform: translateY(20px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
      .mc-modal-header { display: flex; align-items: center; justify-content: space-between; padding: 1.25rem 1.5rem; border-bottom: 1px solid var(--border); background: var(--background); }
      .mc-modal-title { font-family: 'Playfair Display', Georgia, serif; font-size: 1.15rem; font-weight: 800; color: var(--text-main); margin: 0; }
      .mc-modal-close { background: transparent; border: none; color: var(--text-muted); cursor: pointer; display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 6px; transition: all 0.2s; }
      .mc-modal-close:hover { background: var(--border); color: var(--text-main); }
      .mc-modal-body { padding: 1.5rem; display: flex; flex-direction: column; gap: 1rem; }
      .mc-modal-desc { font-size: 0.88rem; color: var(--text-muted); line-height: 1.6; margin: 0 0 0.5rem 0; }
      .mc-modal-error { background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3); color: #DC2626; padding: 0.75rem 1rem; font-size: 0.82rem; font-weight: 600; margin: 1rem 1.5rem 0; border-radius: 8px; }
      .mc-form-group { display: flex; flex-direction: column; gap: 0.4rem; }
      .mc-form-group label { font-size: 0.75rem; font-weight: 700; color: var(--text-main); }
      .mc-form-group input, .mc-form-group select { padding: 0.65rem 0.85rem; border-radius: 8px; border: 1.5px solid var(--border); background: var(--background); color: var(--text-main); font-size: 0.88rem; font-family: inherit; transition: all 0.2s; }
      .mc-form-group input:focus, .mc-form-group select:focus { outline: none; border-color: var(--gold); box-shadow: 0 0 0 3px color-mix(in srgb, var(--gold) 15%, transparent); }
      .mc-pw-wrap { position: relative; display: flex; align-items: center; }
      .mc-pw-wrap input { width: 100%; padding-right: 2.5rem; }
      .mc-pw-toggle { position: absolute; right: 0.6rem; background: transparent; border: none; color: var(--text-muted); cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 0.2rem; }
      .mc-pw-toggle:hover { color: var(--text-main); }
      .mc-modal-footer { display: flex; justify-content: flex-end; gap: 0.5rem; padding-top: 1rem; border-top: 1px solid var(--border); margin-top: 0.5rem; }

      /* ============ SKELETON & EMPTY & INFO ============ */
      .mc-skeleton { padding: 0; } .mc-skel-head { height: 44px; background: var(--background); border-bottom: 1px solid var(--border); animation: pulse 1.5s ease-in-out infinite; } .mc-skel-row { height: 68px; background: var(--surface); border-bottom: 1px solid var(--border); animation: pulse 1.5s ease-in-out infinite; } .mc-skel-row:last-child { border-bottom: none; } @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
      .mc-empty { position: relative; padding: 3rem 1.5rem; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 0.5rem; overflow: hidden; } .mc-empty-glow { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 300px; height: 300px; background: radial-gradient(circle, color-mix(in srgb, var(--gold) 15%, transparent) 0%, transparent 70%); filter: blur(40px); opacity: 0.6; pointer-events: none; animation: empty-pulse 4s ease-in-out infinite; } @keyframes empty-pulse { 0%, 100% { opacity: 0.4; transform: translate(-50%, -50%) scale(1); } 50% { opacity: 0.7; transform: translate(-50%, -50%) scale(1.1); } } .mc-empty-icon { position: relative; z-index: 1; width: 68px; height: 68px; border-radius: 50%; background: var(--background); border: 1px solid var(--border); color: var(--text-muted); display: flex; align-items: center; justify-content: center; margin-bottom: 0.5rem; animation: icon-float 3s ease-in-out infinite; } @keyframes icon-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } } .mc-empty-title { position: relative; z-index: 1; font-family: 'Playfair Display', Georgia, serif; font-weight: 700; font-size: 1rem; color: var(--text-main); } .mc-empty-sub { position: relative; z-index: 1; font-size: 0.85rem; color: var(--text-muted); max-width: 360px; } .mc-empty-btn { position: relative; z-index: 1; margin-top: 0.75rem; padding: 0.5rem 1rem; border-radius: 8px; background: var(--gold-soft); color: var(--gold); border: 1px solid color-mix(in srgb, var(--gold) 40%, transparent); font-weight: 600; font-size: 0.8rem; cursor: pointer; transition: all 0.2s; font-family: inherit; } .mc-empty-btn:hover { background: var(--gold); color: white; transform: translateY(-1px); box-shadow: 0 4px 16px -4px color-mix(in srgb, var(--gold) 50%, transparent); }
      .mc-info-panel { display: flex; gap: 0.85rem; background: var(--gold-soft); border: 1px solid color-mix(in srgb, var(--gold) 40%, transparent); border-radius: 14px; padding: 1rem 1.25rem; position: relative; overflow: hidden; } .mc-info-panel::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, transparent, var(--gold), transparent); opacity: 0.7; } .mc-info-icon { width: 38px; height: 38px; border-radius: 10px; background: linear-gradient(135deg, var(--gold) 0%, var(--maroon-light) 100%); color: white; display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 4px 12px -2px color-mix(in srgb, var(--gold) 50%, transparent); } .mc-info-body { flex: 1; min-width: 0; } .mc-info-title { font-family: 'Playfair Display', Georgia, serif; font-weight: 800; font-size: 0.9rem; color: var(--text-main); margin-bottom: 0.4rem; } .mc-info-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.3rem; } .mc-info-list li { font-size: 0.8rem; color: var(--text-muted); line-height: 1.55; padding-left: 1rem; position: relative; } .mc-info-list li::before { content: '•'; position: absolute; left: 0; color: var(--gold); font-weight: 900; } .mc-info-list strong { color: var(--text-main); font-weight: 700; }
      @media (max-width: 640px) { .mc-table th:nth-child(2), .mc-table td:nth-child(2) { min-width: 140px; } }
    `}</style>
  );
}