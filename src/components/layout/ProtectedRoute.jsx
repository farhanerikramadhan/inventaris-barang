import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore, ROLES } from "../../stores/authStore";

export default function ProtectedRoute({ allowedRoles }) {
  const { user, profile, loading } = useAuthStore();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-red-500">
          Profil tidak ditemukan. Hubungi developer.
        </p>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    // Guru landing ke /items, role lain ke /dashboard
    const fallback = profile.role === ROLES.GURU ? "/items" : "/dashboard";
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
}