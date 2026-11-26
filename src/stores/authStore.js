import { create } from "zustand";
import { supabase } from "../lib/supabase";

export const useAuthStore = create((set, get) => ({
  user: null,
  profile: null,
  loading: true,

  init: async () => {
    set({ loading: true });

    try {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (error) throw error;

      if (session?.user) {
        await get().fetchProfile(session.user);
      } else {
        set({ user: null, profile: null, loading: false });
      }
    } catch (error) {
      console.error("INIT AUTH ERROR:", error);
      set({ user: null, profile: null, loading: false });
    }

    supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        // Ambil profil setelah callback autentikasi selesai.
        Promise.resolve().then(() => get().fetchProfile(session.user));
      } else {
        set({ user: null, profile: null, loading: false });
      }
    });
  },

  fetchProfile: async (authUser) => {
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("id, full_name, role, is_active")
      .eq("id", authUser.id)
      .maybeSingle();

    if (error) {
      console.error("FETCH PROFILE ERROR:", error);
      set({ user: authUser, profile: null, loading: false });
      throw new Error(`Gagal mengambil profil: ${error.message}`);
    }

    if (!profile) {
      set({ user: authUser, profile: null, loading: false });
      throw new Error(
        "Profil akun tidak ditemukan di tabel profiles. Periksa data dan trigger Supabase."
      );
    }

    set({ user: authUser, profile, loading: false });
    return profile;
  },

  login: async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      console.error("SUPABASE LOGIN ERROR:", error);
      throw error;
    }

    try {
      const profile = await get().fetchProfile(data.user);

      if (profile.is_active !== true) {
        await supabase.auth.signOut();
        set({ user: null, profile: null, loading: false });

        throw new Error(
          "Akun Anda belum disetujui Super Admin. Silakan hubungi admin."
        );
      }

      return data;
    } catch (error) {
      // Jangan mempertahankan sesi jika profil gagal dibaca.
      await supabase.auth.signOut();
      set({ user: null, profile: null, loading: false });
      throw error;
    }
  },

  // REGISTER: profil dibuat otomatis oleh trigger Supabase
  register: async (email, password, fullName) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
      },
    });

    if (error) {
      console.error("REGISTER ERROR:", error);
      throw error;
    }

    if (!data.user) {
      throw new Error("Gagal membuat akun.");
    }

    // Tidak perlu insert ke profiles karena sudah ditangani trigger.
    if (data.session) {
      await supabase.auth.signOut();
    }

    return data.user;
  },

  logout: async () => {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    set({ user: null, profile: null, loading: false });
  },

  hasRole: (...roles) => {
    const role = get().profile?.role;
    return roles.includes(role);
  },
}));