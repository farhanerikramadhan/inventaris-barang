import { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import { useAuthStore, ROLES } from "./stores/authStore";
import { useThemeStore } from "./stores/themeStore";

import ProtectedRoute from "./components/layout/ProtectedRoute";
import AppLayout from "./components/layout/AppLayout";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Items from "./pages/Items";
import ItemDetailPage from "./pages/ItemDetailPage";
import UnitDetailPage from "./pages/UnitDetailPage";
import Scan from "./pages/Scan";
import Categories from "./pages/Categories";
import Locations from "./pages/Locations";
import Users from "./pages/Users";
import ActivityLog from "./pages/ActivityLog";
import Print from "./pages/Print";
import Reports from "./pages/Reports";
import ReportsPrint from "./pages/ReportsPrint";

import Requests from "./pages/Requests";
import RequestDetailPage from "./pages/RequestDetailPage";
import Approvals from "./pages/Approvals";

export default function App() {
  const init = useAuthStore((s) => s.init);

  useEffect(() => {
    init();
    useThemeStore.getState();
  }, [init]);

  return (
    <Routes>
      {/* PUBLIC */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* SEMUA ROLE LOGIN — Scan, Barang, Detail */}
      <Route
        element={
          <ProtectedRoute
            allowedRoles={[ROLES.GURU, ROLES.WAKASEK, ROLES.KEPSEK, ROLES.DEVELOPER]}
          />
        }
      >
        <Route element={<AppLayout />}>
          <Route path="/scan" element={<Scan />} />
          <Route path="/items" element={<Items />} />
          <Route path="/items/:id" element={<ItemDetailPage />} />
          <Route path="/units/:id" element={<UnitDetailPage />} />
          <Route path="/requests/:id" element={<RequestDetailPage />} />
        </Route>
      </Route>

      {/* WAKASEK / KEPSEK / DEVELOPER — Dashboard, Print, Laporan, Approval, Semua Permintaan */}
      <Route
        element={
          <ProtectedRoute
            allowedRoles={[ROLES.WAKASEK, ROLES.KEPSEK, ROLES.DEVELOPER]}
          />
        }
      >
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/print" element={<Print />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/requests/all" element={<Requests all />} />
          <Route path="/approvals" element={<Approvals />} />
        </Route>
      </Route>

      {/* WAKASEK / DEVELOPER — Master Data */}
      <Route
        element={
          <ProtectedRoute allowedRoles={[ROLES.WAKASEK, ROLES.DEVELOPER]} />
        }
      >
        <Route element={<AppLayout />}>
          <Route path="/categories" element={<Categories />} />
          <Route path="/locations" element={<Locations />} />
          <Route path="/activity" element={<ActivityLog />} />
        </Route>
      </Route>

      {/* GURU — Permintaan Saya */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.GURU]} />}>
        <Route element={<AppLayout />}>
          <Route path="/requests" element={<Requests />} />
        </Route>
      </Route>

      {/* DEVELOPER — Kelola User */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.DEVELOPER]} />}>
        <Route element={<AppLayout />}>
          <Route path="/users" element={<Users />} />
        </Route>
      </Route>

      {/* PRINT LAPORAN */}
      <Route path="/reports/print" element={<ReportsPrint />} />

      {/* FALLBACK */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}