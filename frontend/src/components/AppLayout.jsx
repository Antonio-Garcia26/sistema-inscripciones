import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

const NAV = {
  ALUMNO: [
    ["/alumno", "Portal"],
    ["/pagos", "Pagos"],
    ["/reinscripcion", "Reinscripción"],
    ["/solicitudes", "Solicitudes"],
    ["/notificaciones", "Notificaciones"],
  ],
  COORDINADOR: [
    ["/coordinacion", "Coordinación"],
    ["/reportes", "Reportes"],
    ["/notificaciones", "Notificaciones"],
  ],
  FINANZAS: [
    ["/pagos/finanzas", "Pagos"],
    ["/reportes", "Reportes"],
  ],
  ADMIN: [
    ["/coordinacion", "Coordinación"],
    ["/reportes", "Reportes"],
    ["/pagos/finanzas", "Pagos"],
    ["/notificaciones", "Notificaciones"],
  ],
};

const ROLE_LABEL = {
  ALUMNO: "Alumno",
  COORDINADOR: "Coordinación",
  FINANZAS: "Finanzas",
  ADMIN: "Administración",
};

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = NAV[user?.rol] ?? [];

  function salir() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-shell">
      <header className="app-topbar">
        <div className="app-brand">
          <span className="app-brand-mark">ITT</span>
          <span>Servicios Escolares</span>
        </div>

        <nav className="app-nav" aria-label="Navegación principal">
          {items.map(([to, label]) => (
            <NavLink key={to} to={to} className={({ isActive }) => (isActive ? "active" : "")}>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="app-user">
          <div>
            <strong>{user?.nombre || user?.username}</strong>
            <span className="app-role">{ROLE_LABEL[user?.rol] ?? user?.rol}</span>
          </div>
          <button type="button" className="app-logout" onClick={salir}>
            Salir
          </button>
        </div>
      </header>

      <main className="app-main">{children}</main>
    </div>
  );
}
