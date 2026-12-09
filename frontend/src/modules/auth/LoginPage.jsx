import { useState, useEffect } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { homeForRole, useAuth } from "../../auth/AuthContext";

const DIRECTORIO_ALUMNOS = [
  {
    nc: "22280101",
    nombre: "Ana Sofía Martínez López",
    carrera: "Ing. en Sistemas Computacionales",
    promedio: "95.07",
    situacion: "EN_CURSO",
    badge: "Turno en curso",
    badgeClass: "badge-active",
    descripcion: "Turno oficial de 20 min en curso. Alumna regular sin adeudos; lista para elegir bloques y confirmar.",
  },
  {
    nc: "22280105",
    nombre: "Brenda Romero Castro",
    carrera: "Ing. en Sistemas Computacionales",
    promedio: "94.80",
    situacion: "EN_CURSO",
    badge: "Turno en curso",
    badgeClass: "badge-active",
    descripcion: "Mismo slot que Ana Sofía. Permite probar concurrencia de alumnos y reducción de cupos en tiempo real.",
  },
  {
    nc: "22280102",
    nombre: "Luis Fernando Hernández Gómez",
    carrera: "Ingeniería Industrial",
    promedio: "88.00",
    situacion: "ADEUDO",
    badge: "Con adeudo ($2,850)",
    badgeClass: "badge-warning",
    descripcion: "Turno en curso pero bloqueado por adeudo financiero. Genera orden de pago en Solicitudes.",
  },
  {
    nc: "22280103",
    nombre: "Diego Torres Vega",
    carrera: "Ing. en Sistemas Computacionales",
    promedio: "85.50",
    situacion: "PROGRAMADA",
    badge: "Turno en 20 min",
    badgeClass: "badge-info",
    descripcion: "Cita programada para el siguiente slot de hoy. Muestra pantalla de espera con hora de inicio.",
  },
  {
    nc: "22280109",
    nombre: "Rodrigo Nava Salgado",
    carrera: "Ing. en Gestión Empresarial",
    promedio: "83.20",
    situacion: "PROGRAMADA",
    badge: "Turno en 40 min",
    badgeClass: "badge-info",
    descripcion: "Cita programada para hoy en el segundo turno posterior.",
  },
  {
    nc: "22280106",
    nombre: "Valeria Morales Sánchez",
    carrera: "Ingeniería Mecatrónica",
    promedio: "81.40",
    situacion: "PROGRAMADA",
    badge: "Cita mañana 09:00 h",
    badgeClass: "badge-info",
    descripcion: "Cita asignada para el segundo día del calendario general de reinscripciones.",
  },
  {
    nc: "22280104",
    nombre: "Carlos Mendoza Rivas",
    carrera: "Ing. en Sistemas Computacionales",
    promedio: "76.20",
    situacion: "EXPIRADA",
    badge: "Turno vencido",
    badgeClass: "badge-danger",
    descripcion: "Su ventana de 20 minutos ya concluyó. Ideal para registrar un Caso Crítico ante Coordinación.",
  },
  {
    nc: "22280107",
    nombre: "Javier Ortiz Delgado",
    carrera: "Ingeniería Química",
    promedio: "72.80",
    situacion: "EXPIRADA",
    badge: "Turno vencido",
    badgeClass: "badge-danger",
    descripcion: "Turno de las 07:00 h expirado. Demuestra el tratamiento de casos de rezago.",
  },
  {
    nc: "22280108",
    nombre: "Montserrat Domínguez Cruz",
    carrera: "Ing. en Sistemas Computacionales",
    promedio: "91.40",
    situacion: "CONCLUIDA",
    badge: "Reinscrita (Bloque 7B)",
    badgeClass: "badge-success",
    descripcion: "Reinscripción completa con 28 créditos confirmados. Muestra horario cargado y póliza.",
  },
  {
    nc: "22280110",
    nombre: "Alejandro Ruiz Peñaloza",
    carrera: "Ingeniería Industrial (7° Sem)",
    promedio: "90.10",
    situacion: "CONCLUIDA",
    badge: "Reinscrito (Bloque 7A)",
    badgeClass: "badge-success",
    descripcion: "Reinscripción completa en turno matutino de Ingeniería Industrial.",
  },
  {
    nc: "22280111",
    nombre: "Mariana Vázquez Silva",
    carrera: "Ing. en Sistemas Computacionales (1° Sem)",
    promedio: "91.20",
    situacion: "EN_CURSO",
    badge: "1° Semestre Activo",
    badgeClass: "badge-active",
    descripcion: "Turno activo de primer semestre. Oferta de bloques de tronco común (Cálculo, Fundamentos de Prog, etc.).",
  },
  {
    nc: "22280113",
    nombre: "Daniela Flores Reyes",
    carrera: "Ingeniería Industrial (2° Sem)",
    promedio: "88.50",
    situacion: "EN_CURSO",
    badge: "2° Semestre Activo",
    badgeClass: "badge-active",
    descripcion: "Turno activo de segundo semestre. Bloques de Ingeniería Industrial (Cálculo Integral, Álgebra Lineal, etc.).",
  },
  {
    nc: "22280114",
    nombre: "Héctor Guadarrama León",
    carrera: "Ingeniería Mecatrónica (3° Sem)",
    promedio: "86.30",
    situacion: "EN_CURSO",
    badge: "3° Semestre Activo",
    badgeClass: "badge-active",
    descripcion: "Turno activo de tercer semestre. Bloques de Mecatrónica (Dinámica, Mecánica de Materiales, etc.).",
  },
  {
    nc: "22280115",
    nombre: "Fabiola Castillo Nieto",
    carrera: "Ingeniería Química (4° Sem)",
    promedio: "85.80",
    situacion: "EN_CURSO",
    badge: "4° Semestre Activo",
    badgeClass: "badge-active",
    descripcion: "Turno activo de cuarto semestre. Bloques de Química (Fisicoquímica II, Mecánica de Fluidos, etc.).",
  },
  {
    nc: "22280116",
    nombre: "Jorge Soto Mejía",
    carrera: "Ing. en Gestión Empresarial (5° Sem)",
    promedio: "87.10",
    situacion: "EN_CURSO",
    badge: "5° Semestre Activo",
    badgeClass: "badge-active",
    descripcion: "Turno activo de quinto semestre. Bloques de Gestión (Finanzas, Mercadotecnia Estratégica, etc.).",
  },
  {
    nc: "22280117",
    nombre: "Paola Albarrán Cruz",
    carrera: "Ing. en Sistemas Computacionales (6° Sem)",
    promedio: "89.20",
    situacion: "EN_CURSO",
    badge: "6° Semestre Activo",
    badgeClass: "badge-active",
    descripcion: "Turno activo de sexto semestre. Bloques de Sistemas (Inteligencia Artificial, Lenguajes y Autómatas, etc.).",
  },
  {
    nc: "22280112",
    nombre: "Esteban Pérez García",
    carrera: "Ing. en Tecnologías de la Información (7° Sem)",
    promedio: "87.60",
    situacion: "EN_CURSO",
    badge: "7° Semestre Activo",
    badgeClass: "badge-active",
    descripcion: "Turno activo de séptimo semestre. Bloques de TICs (Redes Inalámbricas, Desarrollo Web Integral, etc.).",
  },
  {
    nc: "22280118",
    nombre: "Ricardo Lara Benítez",
    carrera: "Ing. en Tecnologías de la Información (8° Sem)",
    promedio: "86.90",
    situacion: "EN_CURSO",
    badge: "8° Semestre Activo",
    badgeClass: "badge-active",
    descripcion: "Turno activo de octavo semestre. Bloques de TICs (Cloud Computing, Internet de las Cosas IoT, etc.).",
  },
  {
    nc: "22280119",
    nombre: "Carmen Pineda Sánchez",
    carrera: "Ingeniería Industrial (9° Sem)",
    promedio: "93.40",
    situacion: "EN_CURSO",
    badge: "9° Semestre Activo",
    badgeClass: "badge-active",
    descripcion: "Turno activo de noveno semestre. Bloque terminal de Residencia Profesional y Especialidad en Manufactura.",
  },
  {
    nc: "22280120",
    nombre: "Adrián Gil Estrada",
    carrera: "Ingeniería Mecatrónica (8° Sem)",
    promedio: "79.10",
    situacion: "EXPIRADA",
    badge: "8° Sem Vencido",
    badgeClass: "badge-danger",
    descripcion: "Turno de octavo semestre vencido. Permite evaluar solicitud de reprogramación en semestres avanzados.",
  },
];

const DIRECTORIO_PERSONAL = [
  {
    correo: "coordinacion@toluca.tecnm.mx",
    nombre: "Coordinación Académica",
    rol: "COORDINADOR",
    descripcion: "Atención y resolución de casos críticos de alumnos, tablero de reportes y notificaciones.",
  },
  {
    correo: "finanzas@toluca.tecnm.mx",
    nombre: "Recursos Financieros",
    rol: "FINANZAS",
    descripcion: "Conciliación bancaria, adeudos pendientes institucionales y resumen financiero.",
  },
  {
    correo: "admin@toluca.tecnm.mx",
    nombre: "Administrador del Sistema",
    rol: "ADMIN",
    descripcion: "Acceso total: coordinación, pagos, tablero de reportes y consola de notificaciones.",
  },
];

export default function LoginPage() {
  const { login, user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [tab, setTab] = useState("alumnos"); // 'alumnos' | 'calendario' | 'personal'
  const [diaCalendario, setDiaCalendario] = useState(1); // 1 = Hoy, 2 = Mañana
  const [horaFiltro, setHoraFiltro] = useState("07:00");
  const [slots240, setSlots240] = useState([]);
  const [seleccionado, setSeleccionado] = useState(null);

  useEffect(() => {
    fetch("/api/auth/demo-slots")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setSlots240(data))
      .catch(() => {});
  }, []);

  const horasUnicas = Array.from(
    new Set(slots240.filter((s) => s.dia === diaCalendario).map((s) => s.hora))
  ).sort();

  const alumnosFiltradosSlot = slots240.filter(
    (s) => s.dia === diaCalendario && (!horaFiltro || s.hora === horaFiltro)
  );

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

  function seleccionarCuenta(item, esPersonal = false) {
    const cred = esPersonal ? item.correo : item.nc;
    setUsuario(cred);
    setPassword("Demo1234!");
    setSeleccionado(cred);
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
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.24em] text-orange-300">
            Periodo Escolar 2026-2
          </p>
          <h1>Sistema Integral de Inscripciones y Reinscripciones</h1>
          <p className="mt-4 text-sm leading-relaxed text-blue-100/90">
            El calendario general de reinscripciones se encuentra abierto hoy y mañana de <strong>07:00 a 15:00 h</strong> con
            citas escalonadas de <strong>20 minutos</strong> asignadas de acuerdo al promedio académico institucional.
          </p>
        </div>

        <div className="grid gap-2 text-xs text-blue-100/80 border-t border-white/15 pt-5">
          <span>• Autenticación oficial basada en roles y tokens JWT</span>
          <span>• Integración completa de los 8 módulos institucionales</span>
          <span>• Calendario con slots de 20 min y validación en tiempo real</span>
        </div>
      </section>

      <section className="login-form-wrap">
        <div className="login-card">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#003b71] text-xs font-black text-white">
              ITT
            </span>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Iniciar sesión</h2>
              <p className="text-xs text-slate-500">Ingresa con tu matrícula o correo institucional</p>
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
                onChange={(e) => {
                  setUsuario(e.target.value);
                  setSeleccionado(e.target.value);
                }}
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
                placeholder="••••••••"
                required
              />
            </div>

            <button className="login-submit" type="submit" disabled={enviando || !usuario || !password}>
              {enviando ? "Verificando acceso…" : "Entrar al sistema"}
            </button>
          </form>

          <div className="login-directory-wrap">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Directorio oficial de cuentas · Contraseña: <code>Demo1234!</code>
            </p>

            <div className="login-dir-tabs">
              <button
                type="button"
                className={`login-dir-tab ${tab === "alumnos" ? "active" : ""}`}
                onClick={() => setTab("alumnos")}
              >
                Casos de Evaluación ({DIRECTORIO_ALUMNOS.length})
              </button>
              <button
                type="button"
                className={`login-dir-tab ${tab === "calendario" ? "active" : ""}`}
                onClick={() => setTab("calendario")}
              >
                Calendario 2 Días (240 Alumnos)
              </button>
              <button
                type="button"
                className={`login-dir-tab ${tab === "personal" ? "active" : ""}`}
                onClick={() => setTab("personal")}
              >
                Personal ({DIRECTORIO_PERSONAL.length})
              </button>
            </div>

            <div className="login-accounts-list">
              {tab === "calendario" && (
                <div style={{ padding: "8px 0" }}>
                  <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
                    <button
                      type="button"
                      style={{
                        flex: 1,
                        padding: "6px 10px",
                        fontSize: "0.75rem",
                        fontWeight: "bold",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        background: diaCalendario === 1 ? "#003b71" : "#f1f5f9",
                        color: diaCalendario === 1 ? "#ffffff" : "#334155",
                        cursor: "pointer",
                      }}
                      onClick={() => setDiaCalendario(1)}
                    >
                      Día 1: Hoy (07:00 - 15:00)
                    </button>
                    <button
                      type="button"
                      style={{
                        flex: 1,
                        padding: "6px 10px",
                        fontSize: "0.75rem",
                        fontWeight: "bold",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        background: diaCalendario === 2 ? "#003b71" : "#f1f5f9",
                        color: diaCalendario === 2 ? "#ffffff" : "#334155",
                        cursor: "pointer",
                      }}
                      onClick={() => setDiaCalendario(2)}
                    >
                      Día 2: Mañana (07:00 - 15:00)
                    </button>
                  </div>

                  <div style={{ marginBottom: "10px" }}>
                    <label style={{ display: "block", fontSize: "0.7rem", fontWeight: "bold", color: "#475569", marginBottom: "4px" }}>
                      Selecciona un slot horario de 20 minutos (5 alumnos por slot):
                    </label>
                    <select
                      value={horaFiltro}
                      onChange={(e) => setHoraFiltro(e.target.value)}
                      style={{ width: "100%", padding: "6px 8px", fontSize: "0.8rem", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                    >
                      {horasUnicas.map((h) => (
                        <option key={h} value={h}>
                          Slot {h} h — {diaCalendario === 1 ? "Hoy" : "Mañana"} (5 alumnos)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: "grid", gap: "6px" }}>
                    {alumnosFiltradosSlot.map((item) => {
                      const isSel = seleccionado === item.nc;
                      return (
                        <article
                          key={item.nc}
                          className={`login-account-card ${isSel ? "selected" : ""}`}
                          onClick={() => {
                            setUsuario(item.nc);
                            setPassword("Demo1234!");
                            setSeleccionado(item.nc);
                            setError("");
                          }}
                          style={{ padding: "8px 12px" }}
                        >
                          <div className="login-acc-header">
                            <strong className="login-acc-name">
                              {item.nc} · {item.nombre}
                            </strong>
                            <span className="login-acc-badge badge-active">{item.hora} h</span>
                          </div>
                          <div className="login-acc-sub">
                            {item.carrera} · Semestre {item.sem}° · Promedio: <strong>{item.prom}</strong>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}
              {tab === "alumnos" &&
                DIRECTORIO_ALUMNOS.map((item) => {
                  const isSel = seleccionado === item.nc;
                  return (
                    <article
                      key={item.nc}
                      className={`login-account-card ${isSel ? "selected" : ""}`}
                      onClick={() => seleccionarCuenta(item, false)}
                    >
                      <div className="login-acc-header">
                        <strong className="login-acc-name">
                          {item.nc} · {item.nombre}
                        </strong>
                        <span className={`login-acc-badge ${item.badgeClass}`}>{item.badge}</span>
                      </div>
                      <div className="login-acc-sub">
                        {item.carrera} · Promedio: <strong>{item.promedio}</strong>
                      </div>
                      <p className="login-acc-desc m-0">{item.descripcion}</p>
                    </article>
                  );
                })}

              {tab === "personal" &&
                DIRECTORIO_PERSONAL.map((item) => {
                  const isSel = seleccionado === item.correo;
                  return (
                    <article
                      key={item.correo}
                      className={`login-account-card ${isSel ? "selected" : ""}`}
                      onClick={() => seleccionarCuenta(item, true)}
                    >
                      <div className="login-acc-header">
                        <strong className="login-acc-name">{item.nombre}</strong>
                        <span className="login-acc-badge badge-staff">{item.rol}</span>
                      </div>
                      <div className="login-acc-sub">{item.correo}</div>
                      <p className="login-acc-desc m-0">{item.descripcion}</p>
                    </article>
                  );
                })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
