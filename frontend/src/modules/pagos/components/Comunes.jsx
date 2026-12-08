import { NavLink } from "react-router-dom";
import { ESTATUS_REFERENCIA, RESULTADO_CONCILIACION } from "../services/formato";
import s from "../Pagos.module.css";

const TONO = {
  PENDIENTE: "aviso",
  CONCILIADO: "ok",
  VENCIDO: "neutro",
  CANCELADO: "neutro",
  MONTO_DIFERENTE: "error",
  SIN_REFERENCIA: "error",
  DUPLICADO: "aviso",
  REFERENCIA_VENCIDA: "error",
  REFERENCIA_CANCELADA: "error",
  FORMATO_INVALIDO: "error",
};

/** Etiqueta de color. Con {@code resultado} muestra el texto de conciliación en lugar del de la referencia. */
export function Estatus({ valor, resultado = false }) {
  const texto = (resultado ? RESULTADO_CONCILIACION[valor] : ESTATUS_REFERENCIA[valor]) ?? valor;
  return <span className={`${s.badge} ${s[TONO[valor] ?? "neutro"]}`}>{texto}</span>;
}

export function Mensaje({ tipo = "error", children }) {
  if (!children) return null;
  return (
    <p className={`${s.mensaje} ${s[tipo]}`} role={tipo === "error" ? "alert" : "status"}>
      {children}
    </p>
  );
}

export function Encabezado({ titulo, subtitulo }) {
  return (
    <header className={s.encabezado}>
      <div>
        <h1>{titulo}</h1>
        {subtitulo && <p>{subtitulo}</p>}
      </div>
      <nav className={s.nav} aria-label="Secciones de Pagos">
        <NavLink end to="/pagos" className={({ isActive }) => (isActive ? s.activo : undefined)}>
          Mis adeudos
        </NavLink>
        <NavLink to="/pagos/finanzas" className={({ isActive }) => (isActive ? s.activo : undefined)}>
          Finanzas
        </NavLink>
      </nav>
    </header>
  );
}
