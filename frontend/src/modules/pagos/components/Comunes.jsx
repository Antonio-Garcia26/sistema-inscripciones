import { NavLink } from "react-router-dom";
import { ESTATUS_REFERENCIA, ESTATUS_REVISION, RESULTADO_CONCILIACION } from "../services/formato";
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
  CORREGIDO: "ok",
  DESCARTADO: "neutro",
};

const TEXTOS = { referencia: ESTATUS_REFERENCIA, resultado: RESULTADO_CONCILIACION, revision: ESTATUS_REVISION };

/** Etiqueta de color. {@code tipo}: referencia (por defecto), resultado de conciliación o revisión. */
export function Estatus({ valor, tipo = "referencia" }) {
  const texto = TEXTOS[tipo][valor] ?? valor;
  const tono = tipo === "revision" && valor === "PENDIENTE" ? "aviso" : TONO[valor];
  return <span className={`${s.badge} ${s[tono ?? "neutro"]}`}>{texto}</span>;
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
