import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { homeForRole, useAuth } from "../../auth/AuthContext";

const DEMO = [
  { label: "Alumno regular", usuario: "22280101", detalle: "Sin adeudos" },
  { label: "Alumno con adeudo", usuario: "22280102", detalle: "Adeudo pendiente" },
  { label: "Coordinación", usuario: "coordinacion@toluca.tecnm.mx", detalle: "Casos y reportes" },
  { label: "Finanzas", usuario: "finanzas@toluca.tecnm.mx", detalle: "Pagos y conciliación" },
  { label: "Administración", usuario: "admin@toluca.tecnm.mx", detalle: "Acceso total" },
];

export default function LoginPage() {
  const { login, user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  if (!loading && user) {
    return <Navigate to={homeForRole(user.rol)} replace />;
  }

  async function enviar(evento) {
    evento.preventDefault();
    setError("");
    setEnviando(true);
    try {
      const perfil = await login(usuario.trim(), password);
      const destino = location.state?.from?.pathname || homeForRole(perfil.rol);
      navigate(destino, { replace: true });
    } catch (e) {
      setError(e.message);
    } finally {
      setEnviando(false);
    }
  }

  function usarDemo(cuenta) {
    setUsuario(cuenta.usuario);
    setPassword("Demo1234!");
    setError("");
  }

  return (
    <div className="login-page">
      <section className="login-brand">
        <div className="flex items-center gap-3">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-orange-500 text-sm font-black text-white">
            ITT
          </span>
          <div className="leading-tight">
            <p className="m-0 text-[10px] font-semibold uppercase tracking-[0.22em] text-orange-300">
              Tecnológico Nacional de México
            </p>
            <p className="m-0 text-base font-semibold text-white">Instituto Tecnológico de Toluca</p>
          </div>
        </div>

        <div>
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.24em] text-orange-300">
            Sistema integral
          </p>
          <h1>Inscripciones, reinscripciones y servicios escolares.</h1>
          <p className="mt-6">
            Portal único para alumnos, coordinación, finanzas y administración. Consulta
            información académica, pagos, solicitudes, notificaciones y reportes en un solo lugar.
          </p>
        </div>

        <div className="grid gap-2 text-xs text-blue-100/80">
          <span>• Autenticación con roles y JWT</span>
          <span>• Módulos integrados de los ocho equipos</span>
          <span>• Datos de demostración listos para probar</span>
        </div>
      </section>

      <section className="login-form-wrap">
        <div className="login-card">
          <div className="mb-5 flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#003b71] text-xs font-black text-white">
              ITT
            </span>
            <div>
              <h2>Iniciar sesión</h2>
              <p className="muted">Usa tu matrícula o correo institucional.</p>
            </div>
          </div>

          {error && <p className="login-error">{error}</p>}

          <form onSubmit={enviar}>
            <div className="login-field">
              <label htmlFor="login-usuario">Matrícula o correo</label>
              <input
                id="login-usuario"
                autoComplete="username"
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
                placeholder="22280101 o correo@toluca.tecnm.mx"
                required
              />
            </div>

            <div className="login-field">
              <label htmlFor="login-password">Contraseña</label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Demo1234!"
                required
              />
            </div>

            <button className="login-submit" type="submit" disabled={enviando || !usuario || !password}>
              {enviando ? "Validando…" : "Entrar al sistema"}
            </button>
          </form>

          <p className="login-demo-title">Cuentas de demostración · contraseña Demo1234!</p>
          <div className="login-demo-grid">
            {DEMO.map((cuenta) => (
              <button key={cuenta.usuario} type="button" onClick={() => usarDemo(cuenta)}>
                {cuenta.label}
                <span className="block text-[10px] font-normal text-slate-500">{cuenta.detalle}</span>
              </button>
            ))}
          </div>

          <p className="mt-5 text-[11px] leading-5 text-slate-400">
            Al continuar aceptas el uso de este entorno de demostración. Los datos mostrados
            provienen de la base de datos local del proyecto.
          </p>
        </div>
      </section>
    </div>
  );
}
