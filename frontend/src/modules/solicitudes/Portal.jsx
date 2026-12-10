import logo from "./documentos/tecnm.jpg";
import { estados, fecha, hora } from "./servicio";
import s from "./Solicitudes.module.css";

const trazos = {
  orden: "M5 3h14a1 1 0 0 1 1 1v17l-4-2-4 2-4-2-4 2V4a1 1 0 0 1 1-1ZM8 8h8m-8 4h8m-8 4h4",
  factura: "M6 3h8l5 5v13H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm8 0v6h5M8 13h7m-7 4h7",
  caso: "M21 11a8 8 0 0 1-8 8H8l-5 2 1.5-4.7A8 8 0 0 1 4 7a8 8 0 0 1 6-4h3a8 8 0 0 1 8 8Zm-9-4v5m0 3h.01",
  historial: "M3 12a9 9 0 1 0 3-7L3 8m0-5v5h5m4-1v5l3 2",
  flecha: "M4 12h15m-6-6 6 6-6 6",
  volver: "M20 12H5m6-6-6 6 6 6",
  aceptar: "m5 12 4 4L19 6",
};

export function Icono({ nombre, size = 23 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={trazos[nombre]} /></svg>;
}

export function Marco({ children, zona }) {
  return <div className={s.marco}>
    <header className={s.marca}>
      <img src={logo} alt="Tecnológico Nacional de México" />
      <div><strong>Instituto Tecnológico de Toluca</strong><small>Inscripciones y reinscripciones</small></div>
      <span>{zona}</span>
    </header>
    <main className={s.contenido}>{children}</main>
  </div>;
}

export function Estado({ valor }) {
  const textos = { VIGENTE: "Vigente", VENCIDA: "Vencida", ...estados };
  return <span className={s.estado} data-estado={valor}>{textos[valor] ?? valor}</span>;
}

export function Vacio({ icono = "historial", titulo, detalle }) {
  return <div className={s.vacio}><span className={s.icono}><Icono nombre={icono} /></span><strong>{titulo}</strong>{detalle && <p>{detalle}</p>}</div>;
}

export function DetalleCaso({ caso }) {
  const pasos = ["RECIBIDO", "EN_REVISION", "RESUELTO"];
  const actual = pasos.indexOf(caso.estado);
  return <section className={s.detalleCaso}>
    <p className={s.descripcion}>{caso.descripcion}</p>
    <div className={s.cita}>
      <strong>{caso.cita_inicio ? "Horario de atención" : caso.estado === "RESUELTO" ? "Caso cerrado sin horario registrado" : "Horario por asignar"}</strong>
      {caso.cita_inicio
        ? <p><time dateTime={new Date(caso.cita_inicio).toISOString()}>{fecha(caso.cita_inicio)}</time> a {hora(new Date(new Date(caso.cita_inicio).getTime() + 30 * 60_000))} · hora del centro de México</p>
        : caso.estado !== "RESUELTO" && <p>Coordinación confirmará aquí la fecha y hora de atención.</p>}
    </div>
    <ol className={s.timeline} aria-label="Progreso del caso">
      {pasos.map((paso, i) => {
        const momento = i === 0 ? caso.creado_en : i === actual ? caso.actualizado_en : null;
        return <li key={paso} data-paso={i > actual ? "futuro" : i === actual ? "actual" : "completo"}
          aria-current={i === actual ? "step" : undefined}>
          <strong>{estados[paso]}</strong>
          <small>{momento ? fecha(momento) : i < actual ? "Etapa completada" : "Pendiente"}</small>
        </li>;
      })}
    </ol>
    {caso.respuesta && <div className={s.respuesta}><strong>Respuesta de coordinación</strong><p>{caso.respuesta}</p></div>}
  </section>;
}
