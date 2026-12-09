import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, homeForRole, useAuth } from "./auth/AuthContext";
import ProtectedRoute from "./auth/ProtectedRoute";
import AppLayout from "./components/AppLayout";
import LoginPage from "./modules/auth/LoginPage";
import StudentPortal from "./modules/portal-alumno/components/student-portal";
import Reinscripcion from "./modules/reinscripcion/routes";
import MisAdeudosPage from "./modules/pagos/pages/MisAdeudosPage";
import FinanzasPage from "./modules/pagos/pages/FinanzasPage";
import ReciboPage from "./modules/pagos/pages/ReciboPage";
import Solicitudes from "./modules/solicitudes/Solicitudes";
import Coordinacion from "./modules/coordinacion/Coordinacion";
import ReportesPage from "./modules/reportes/pages/ReportesPage";
import NotificacionesPage from "./modules/notificaciones/pages/NotificacionesPage";

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="app-loading">Cargando sesión…</div>;
  }
  return <Navigate to={user ? homeForRole(user.rol) : "/login"} replace />;
}

function NotFound() {
  return (
    <div className="app-loading" style={{ textAlign: "center" }}>
      <div>
        <p style={{ fontSize: "2rem", fontWeight: 800, margin: 0 }}>404</p>
        <p style={{ margin: "0.35rem 0 1rem", color: "#64748b" }}>Página no encontrada</p>
        <Link to="/" style={{ color: "#003b71", fontWeight: 700 }}>
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}

function layout(element, roles) {
  return (
    <ProtectedRoute roles={roles}>
      <AppLayout>{element}</AppLayout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<LoginPage />} />

          {/* El portal del alumno conserva su propio layout institucional. */}
          <Route
            path="/alumno"
            element={
              <ProtectedRoute roles={["ALUMNO"]}>
                <StudentPortal showDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reinscripcion"
            element={
              <ProtectedRoute roles={["ALUMNO"]}>
                <Reinscripcion />
              </ProtectedRoute>
            }
          />

          {/* Módulos con la barra de navegación global. */}
          <Route path="/pagos" element={layout(<MisAdeudosPage />, ["ALUMNO"])} />
          <Route path="/pagos/recibo/:idReferencia" element={layout(<ReciboPage />, ["ALUMNO"])} />
          <Route path="/solicitudes" element={layout(<Solicitudes />, ["ALUMNO"])} />
          <Route
            path="/coordinacion"
            element={layout(<Coordinacion />, ["COORDINADOR", "ADMIN"])}
          />
          <Route
            path="/reportes"
            element={layout(<ReportesPage />, ["COORDINADOR", "FINANZAS", "ADMIN"])}
          />
          <Route
            path="/pagos/finanzas"
            element={layout(<FinanzasPage />, ["FINANZAS", "ADMIN"])}
          />
          <Route
            path="/notificaciones"
            element={layout(<NotificacionesPage />, ["ALUMNO", "COORDINADOR", "ADMIN"])}
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
