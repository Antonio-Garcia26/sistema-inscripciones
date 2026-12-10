import { Navigate, useLocation } from "react-router-dom";
import { homeForRole, useAuth } from "./AuthContext";

export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="app-loading">Validando sesión…</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles && !roles.includes(user.rol)) {
    return <Navigate to={homeForRole(user.rol)} replace />;
  }

  return children;
}
