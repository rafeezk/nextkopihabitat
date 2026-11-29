
import {
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";
import { useAuth } from "./AuthProvider";

export default function AuthAdmin() {
  const { user, role, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F3F4F6] dark:bg-[#221f1f]">
        <p className="text-gray-900 dark:text-white">
          Memeriksa akses admin...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ path: location.pathname }}
      />
    );
  }

  if (role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
