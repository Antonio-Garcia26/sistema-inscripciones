import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import { apiFetch, printPdf } from "../../api/client";
import "./reinscripcion.css";

/* Periodos de práctica que trae demo.sql: uno por semestre (DEMO6, DEMO7 y DEMO8). */
const PERIODOS_DEMO = ["DEMO6", "DEMO7", "DEMO8"];
const DEMO = "DEMO7";
const DIAS = [
  { dia: 1, corto: "Lun", nombre: "Lunes" },
  { dia: 2, corto: "Mar", nombre: "Martes" },
  { dia: 3, corto: "Mié", nombre: "Miércoles" },
  { dia: 4, corto: "Jue", nombre: "Jueves" },
  { dia: 5, corto: "Vie", nombre: "Viernes" },
  { dia: 6, corto: "Sáb", nombre: "Sábado" },
];
const COLORES = 6;
const POCOS_LUGARES = 5;

const fecha = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short" });
const hora = new Intl.DateTimeFormat("es-MX", { timeStyle: "short" });

const minutos = (texto) => {
  const [h, m] = texto.split(":").map(Number);
  return h * 60 + m;
};
const textoHora = (total) => `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;

function mensajeError(error) {
  try {
    return JSON.parse(error.message).mensaje || "No se pudo completar la operación.";
  } catch {
    return "No se pudo conectar con el servicio de reinscripción.";
  }
}

/* ---------- Datos derivados ---------- */

function sesionesDe(grupos) {
  return grupos.flatMap((grupo) => (grupo.horario ?? []).map((sesion) => ({
    ...sesion, grupo, ini: minutos(sesion.inicio), fin: minutos(sesion.fin),
  })));
}

/* Arma cada bloque con sus grupos, lugares libres, créditos y rango de horas. */
function armarBloques(carga) {
  const porId = new Map(carga.grupos.map((grupo) => [grupo.id, grupo]));
  return (carga.bloques ?? []).map((bloque) => {
    const grupos = bloque.grupos.map((id) => porId.get(id)).filter(Boolean)
      .sort((a, b) => a.materia.localeCompare(b.materia, "es"));
    const sesiones = sesionesDe(grupos);
    return {
      ...bloque,
      grupos,
      lugares: grupos.length ? Math.min(...grupos.map((grupo) => grupo.disponibles)) : 0,
      creditos: grupos.reduce((suma, grupo) => suma + grupo.creditos, 0),
      desde: sesiones.length ? Math.min(...sesiones.map((s) => s.ini)) : null,
      hasta: sesiones.length ? Math.max(...sesiones.map((s) => s.fin)) : null,
      completo: grupos.length === bloque.grupos.length,
    };
  });
}

/* Un color fijo por materia, igual en todos los bloques. */
function coloresDe(grupos) {
  const materias = [...new Set(grupos.map((grupo) => grupo.materia))].sort((a, b) => a.localeCompare(b, "es"));
  return new Map(materias.map((materia, indice) => [materia, indice % COLORES]));
}

/* "Lun y Mié 7:00–9:00 · Vie 7:00–8:00" */
function resumenHorario(grupo) {
  const tramos = new Map();
  for (const sesion of grupo.horario ?? []) {
    const clave = `${sesion.inicio}-${sesion.fin}`;
    if (!tramos.has(clave)) tramos.set(clave, { ...sesion, dias: [] });
    tramos.get(clave).dias.push(DIAS[sesion.dia - 1].corto);
  }
  return [...tramos.values()].map((t) => {
    const dias = t.dias.length > 1 ? `${t.dias.slice(0, -1).join(", ")} y ${t.dias.at(-1)}` : t.dias[0];
    return `${dias} ${textoHora(minutos(t.inicio))}–${textoHora(minutos(t.fin))}`;
  }).join(" · ");
}

function aulasDe(grupo) {
  return [...new Set((grupo.horario ?? []).map((sesion) => sesion.aula).filter(Boolean))].join(", ");
}

/* ---------- Componentes compartidos ---------- */

function Dialogo({ titulo, mensaje, textoAceptar = "Aceptar", onAceptar, onCancelar }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialogo = ref.current;
    if (dialogo && !dialogo.open) dialogo.showModal();
  }, []);

  return (
    <dialog ref={ref} className="ri-dialog" aria-labelledby="ri-dialog-titulo"
      onCancel={(evento) => { evento.preventDefault(); (onCancelar ?? onAceptar)(); }}>
      <h2 id="ri-dialog-titulo">{titulo}</h2>
      <div className="ri-dialog-cuerpo">{mensaje}</div>
      <div className="ri-dialog-actions">
        {onCancelar && <button type="button" className="ri-btn ri-btn-sec" onClick={onCancelar}>Cancelar</button>}
        <button type="button" className="ri-btn ri-btn-pri" autoFocus onClick={onAceptar}>{textoAceptar}</button>
      </div>
    </dialog>
  );
}

function Calendario({ grupos, colores, mini = false }) {
  const sesiones = sesionesDe(grupos);
  if (sesiones.length === 0) return <p className="ri-muted">Este bloque no tiene horario registrado.</p>;
  const dias = DIAS.slice(0, sesiones.some((s) => s.dia === 6) ? 6 : 5);
  const desde = Math.floor(Math.min(...sesiones.map((s) => s.ini)) / 60) * 60;
  const hasta = Math.ceil(Math.max(...sesiones.map((s) => s.fin)) / 60) * 60;
  const horas = (hasta - desde) / 60;
  const pos = (valor) => `${((valor - desde) / (hasta - desde)) * 100}%`;

  return (
    <div className={mini ? "ri-cal ri-cal-mini" : "ri-cal"} aria-hidden={mini || undefined}
      style={{ "--ri-dias": dias.length, "--ri-horas": horas }}>
      <div className="ri-cal-cabeza">
        <span />
        {dias.map((d) => <span key={d.dia}>{mini ? d.corto.charAt(0) : d.corto}</span>)}
      </div>
      <div className="ri-cal-cuerpo">
        <div className="ri-cal-horas">
          {!mini && Array.from({ length: horas }, (_, i) => (
            <span key={i} style={{ top: pos(desde + i * 60) }}>{textoHora(desde + i * 60)}</span>
          ))}
        </div>
        {dias.map((d) => (
          <div key={d.dia} className="ri-cal-dia">
            {sesiones.filter((s) => s.dia === d.dia).map((s) => (
              <div key={s.grupo.id} className={`ri-cal-clase ri-c${colores.get(s.grupo.materia)}`}
                style={{ top: pos(s.ini), height: `calc(${pos(s.fin)} - ${pos(s.ini)})` }}
                title={mini ? undefined : `${s.grupo.materia} · ${textoHora(s.ini)}–${textoHora(s.fin)}${s.aula ? ` · ${s.aula}` : ""}`}>
                {!mini && <>
                  <strong>{s.grupo.materia}</strong>
                  <span>{textoHora(s.ini)}–{textoHora(s.fin)}{s.aula && ` · ${s.aula}`}</span>
                </>}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function ListaMaterias({ grupos, colores }) {
  return (
    <ul className="ri-materias">
      {grupos.map((grupo) => (
        <li key={grupo.id}>
          <span className={`ri-punto ri-c${colores.get(grupo.materia)}`} aria-hidden="true" />
          <div>
            <strong>{grupo.materia}</strong>
            <span>{resumenHorario(grupo)}</span>
          </div>
          <div className="ri-materia-extra">
            <span>Grupo {grupo.clave}{aulasDe(grupo) && ` · ${aulasDe(grupo)}`}</span>
            <span>{grupo.creditos} créditos</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Encabezado({ children }) {
  return (
    <header className="ri-header">
      <div className="ri-inst">
        <div className="ri-ancho ri-brand">
          <div className="ri-mark" aria-hidden="true">ITT</div>
          <div><p>Tecnológico Nacional de México</p><p>Instituto Tecnológico de Toluca</p></div>
        </div>
      </div>
      <div className="ri-sistema">
        <div className="ri-ancho">
          <span>Sistema de Reinscripción</span>
          {children}
          <Link
            className="ri-btn ri-btn-sec"
            to="/alumno"
            style={{ minHeight: 30, padding: "4px 12px", fontSize: 12 }}
          >
            Volver al portal
          </Link>
        </div>
      </div>
    </header>
  );
}

function Pie() {
  return (
    <footer className="ri-pie">
      <div className="ri-ancho">
        <span>Departamento de Servicios Escolares</span>
        <span>Instituto Tecnológico de Toluca · Tecnológico Nacional de México</span>
      </div>
    </footer>
  );
}

function Panel({ titulo, acciones, children, ...resto }) {
  return (
    <section className="ri-panel" {...resto}>
      <div className="ri-panel-titulo">
        <h2>{titulo}</h2>
        {acciones}
      </div>
      <div className="ri-panel-cuerpo">{children}</div>
    </section>
  );
}

function Titulo({ migas, children, lead, extra }) {
  return (
    <div className="ri-titulo">
      <div>
        <nav className="ri-migas" aria-label="Ubicación">{migas.join(" › ")}</nav>
        <h1>{children}</h1>
        {lead && <p className="ri-lead">{lead}</p>}
      </div>
      {extra}
    </div>
  );
}

function TiempoRestante({ carga, recibida }) {
  const desfase = Date.parse(carga.horaServidor) - recibida;
  const calcular = () => Math.max(0, Date.parse(carga.fin) - (Date.now() + desfase));
  const [restante, setRestante] = useState(calcular);

  useEffect(() => {
    const timer = setInterval(() => setRestante(calcular()), 1000);
    return () => clearInterval(timer);
  });

  const segundos = Math.ceil(restante / 1000);
  const texto = `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`;
  return (
    <div className="ri-timer" data-urgente={segundos <= 300} role="timer" aria-live="off">
      <span>Tiempo restante</span>
      <strong>{texto}</strong>
    </div>
  );
}

/* ---------- Vista: elegir bloque ---------- */

function TarjetaBloque({ bloque, colores, elegido, motivo, onElegir }) {
  const lleno = bloque.lugares <= 0;
  return (
    <article className="ri-bloque" data-elegido={elegido} data-lleno={lleno || undefined}
      onClick={() => !lleno && onElegir()}>
      <div className="ri-bloque-cabeza">
        <h3>Bloque {bloque.clave}</h3>
        {bloque.nombre && <span>{bloque.nombre}</span>}
        {elegido && <span className="ri-check" aria-hidden="true">✓</span>}
      </div>
      <div className="ri-bloque-cuerpo">
        <Calendario grupos={bloque.grupos} colores={colores} mini />
        <dl className="ri-bloque-datos">
          <div><dt>Horario</dt><dd>{bloque.desde !== null ? `${textoHora(bloque.desde)} a ${textoHora(bloque.hasta)} h` : "—"}</dd></div>
          <div><dt>Materias</dt><dd>{bloque.grupos.length} · {bloque.creditos} créditos</dd></div>
          <div><dt>Lugares disponibles</dt><dd>
            {lleno ? <span className="ri-tag ri-tag-lleno">Cupo lleno</span>
              : bloque.lugares <= POCOS_LUGARES ? <span className="ri-tag ri-tag-pocos">Últimos {bloque.lugares}</span>
              : bloque.lugares}
          </dd></div>
        </dl>
        <button type="button" className={elegido ? "ri-btn ri-btn-pri" : "ri-btn ri-btn-sec"} disabled={lleno}
          aria-pressed={elegido} onClick={(evento) => { evento.stopPropagation(); onElegir(); }}>
          {lleno ? "Sin cupo" : elegido ? "Bloque seleccionado" : "Seleccionar"}
        </button>
        {motivo && !lleno && <p className="ri-aviso-mini">{motivo}</p>}
      </div>
    </article>
  );
}

function ElegirBloque({ carga, recibida, pendiente, demo, onSalir, onInscribir }) {
  const bloques = armarBloques(carga);
  const colores = coloresDe(carga.grupos);
  const [elegidoId, setElegidoId] = useState(null);
  const detalleRef = useRef(null);
  const elegido = bloques.find((bloque) => bloque.id === elegidoId);

  const motivoDe = (bloque) => {
    if (!bloque.completo) return "Faltan datos de este bloque.";
    if (bloque.creditos < carga.creditosMin) return `Suma ${bloque.creditos} créditos y tu mínimo es ${carga.creditosMin}.`;
    if (bloque.creditos > carga.creditosMax) return `Suma ${bloque.creditos} créditos y tu máximo es ${carga.creditosMax}.`;
    return null;
  };

  function elegir(bloque) {
    setElegidoId(bloque.id);
    requestAnimationFrame(() => detalleRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  const paso = elegido ? 2 : 1;
  const motivo = elegido && motivoDe(elegido);

  return (
    <div className="ri-page">
      <Encabezado>
        <TiempoRestante carga={carga} recibida={recibida} />
      </Encabezado>
      <main className="ri-shell">
        <Titulo migas={["Inicio", "Reinscripción", "Selección de bloque"]}
          lead="Todos los bloques incluyen las mismas materias de tu semestre; solo cambia el horario. Selecciona el que mejor se ajuste a tus actividades."
          extra={<button type="button" className="ri-btn ri-btn-sec" onClick={onSalir}>Volver a reinscripción</button>}>
          Selección de bloque
          {carga.semestre && <span className="ri-tag ri-tag-titulo">{carga.semestre}° semestre</span>}
          {demo && <span className="ri-tag ri-tag-titulo">Demostración</span>}
        </Titulo>

        <ol className="ri-pasos" aria-label="Pasos">
          <li data-estado={paso === 1 ? "actual" : "hecho"}><span>1</span>Seleccionar bloque</li>
          <li data-estado={paso === 2 ? "actual" : undefined}><span>2</span>Revisar horario</li>
          <li><span>3</span>Confirmar inscripción</li>
        </ol>

        <Panel titulo="Bloques disponibles">
          {bloques.length === 0
            ? <p className="ri-nota">No hay bloques disponibles para este periodo.</p>
            : <div className="ri-bloques">
                {bloques.map((bloque) => (
                  <TarjetaBloque key={bloque.id} bloque={bloque} colores={colores} elegido={bloque.id === elegidoId}
                    motivo={motivoDe(bloque)} onElegir={() => elegir(bloque)} />
                ))}
              </div>}
        </Panel>

        {elegido && (
          <div ref={detalleRef} className="ri-ancla">
            <Panel titulo={`Horario del Bloque ${elegido.clave}${elegido.nombre ? ` · ${elegido.nombre}` : ""}`}>
              <p className="ri-resumen">
                <span><strong>{elegido.grupos.length}</strong> materias</span>
                <span><strong>{elegido.creditos}</strong> créditos</span>
                <span><strong>{elegido.lugares}</strong> lugares disponibles</span>
              </p>
              <Calendario grupos={elegido.grupos} colores={colores} />
              <h3 className="ri-subtitulo">Materias incluidas</h3>
              <ListaMaterias grupos={elegido.grupos} colores={colores} />
              <div className="ri-confirmar">
                {motivo
                  ? <p className="ri-aviso">{motivo} Selecciona otro bloque o acude a Servicios Escolares.</p>
                  : <p className="ri-muted">Al confirmar quedarás inscrito en las {elegido.grupos.length} materias de este bloque. Esta operación no se puede modificar.</p>}
                <button type="button" className="ri-btn ri-btn-ok ri-btn-grande" disabled={pendiente || Boolean(motivo) || elegido.lugares <= 0}
                  onClick={() => onInscribir(elegido)}>
                  Inscribirme en el Bloque {elegido.clave}
                </button>
              </div>
            </Panel>
          </div>
        )}
      </main>
      <Pie />
    </div>
  );
}

/* ---------- Vista: portal ---------- */

function Portal({ formulario, children }) {
  return (
    <div className="ri-page">
      <Encabezado />
      <main className="ri-shell">
        <Titulo migas={["Inicio", "Reinscripción"]}>Reinscripción</Titulo>
        {formulario}
        {children}
      </main>
      <Pie />
    </div>
  );
}

function bloqueInscrito(carga) {
  const elegidos = new Set(carga.grupos.filter((grupo) => grupo.seleccionado).map((grupo) => grupo.id));
  return (carga.bloques ?? []).find((bloque) =>
    bloque.grupos.length === elegidos.size && bloque.grupos.every((id) => elegidos.has(id)));
}

/* Datos ficticios del alumno de demostración. Con el inicio de sesión vendrán del módulo académico. */
const ALUMNO_DEMO = {
  nombre: "ALUMNO DE DEMOSTRACIÓN",
  control: "00000000",
  carrera: "INGENIERÍA EN SISTEMAS COMPUTACIONALES",
  especialidad: "TECNOLOGÍAS EMERGENTES",
  correo: "alumno.demo@escuela.edu.mx",
};

const ESTATUS = {
  PENDIENTE: "PENDIENTE DE REINSCRIPCIÓN",
  ABIERTA: "EN REINSCRIPCIÓN",
  VENCIDA: "REINSCRIPCIÓN NO REALIZADA",
  FINALIZADA: "REINSCRITO",
};

function DatosAlumno({ carga, periodo, alumno }) {
  return (
    <Panel titulo="Información del alumno">
      <div className="ri-alumno">
        <div className="ri-alumno-nombre">
          <p className="ri-estado-etiqueta">Nombre</p>
          <h2>{alumno?.nombre ?? "Alumno autenticado"}</h2>
          {alumno && <p className="ri-alumno-correo"><span>Correo institucional:</span> {alumno.correo}</p>}
        </div>
        <ul className="ri-alumno-datos">
          {alumno && <>
            <li><strong>Número de control:</strong> {alumno.control}</li>
            <li><strong>Carrera:</strong> {alumno.carrera}</li>
            <li><strong>Especialidad:</strong> {alumno.especialidad}</li>
          </>}
          {carga.semestre && <li><strong>Semestre a cursar:</strong> {carga.semestre}°</li>}
          <li><strong>Periodo:</strong> {periodo}</li>
          <li><strong>Créditos permitidos:</strong> {carga.creditosMin === carga.creditosMax
            ? carga.creditosMin : `${carga.creditosMin} a ${carga.creditosMax}`}</li>
          <li><strong>Estatus:</strong> <span className="ri-estatus" data-estado={carga.estado}>{ESTATUS[carga.estado]}</span></li>
        </ul>
      </div>
    </Panel>
  );
}

const ICONOS = {
  bloque: <><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M3 9h18M8 2v4M16 2v4M8 14h3M13 14h3M8 17h3" /></>,
  reloj: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  practica: <><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v4h4" /></>,
  imprimir: <><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2" /><rect x="6" y="14" width="12" height="7" /></>,
  actualizar: <><path d="M20 12a8 8 0 1 1-2.4-5.7" /><path d="M20 4v4h-4" /></>,
  listo: <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>,
};

function Icono({ nombre }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">{ICONOS[nombre]}</svg>
  );
}

function Accion({ icono, titulo, texto, tono = "normal", disabled, onClick }) {
  return (
    <button type="button" className="ri-accion" data-tono={tono} disabled={disabled} onClick={onClick}>
      <span className="ri-accion-icono"><Icono nombre={icono} /></span>
      <span className="ri-accion-texto"><strong>{titulo}</strong><span>{texto}</span></span>
    </button>
  );
}

function PanelReinscripcion({ carga, pendiente, onEntrar, onActualizar }) {
  const fin = hora.format(new Date(carga.fin));
  let principal;

  if (carga.tieneAdeudo && carga.estado === "ABIERTA") {
    principal = {
      icono: "alerta",
      tono: "alerta",
      titulo: "Reinscripción bloqueada por adeudo",
      texto: "Tienes adeudos pendientes en Recursos Financieros. Genera tu orden de pago en Solicitudes.",
      disabled: true,
    };
  } else {
    principal = {
      PENDIENTE: {
        icono: "reloj",
        tono: "espera",
        titulo: "Tu turno aún no empieza",
        texto: `Tu cita está programada a partir de las ${hora.format(new Date(carga.inicio))} del ${fecha.format(new Date(carga.inicio))}.`,
        disabled: true,
      },
      ABIERTA: {
        icono: "bloque",
        tono: "destacado",
        titulo: "¡Es tu turno! Elegir mi bloque",
        texto: `Tienes hasta las ${fin} para seleccionar y confirmar tu bloque de materias.`,
        onClick: onEntrar,
      },
      VENCIDA: {
        icono: "reloj",
        tono: "alerta",
        titulo: "Tu turno de reinscripción ha concluido",
        texto: "Tu ventana de 20 minutos finalizó. Acude a Coordinación o registra un Caso Crítico.",
        disabled: true,
      },
      FINALIZADA: {
        icono: "listo",
        tono: "listo",
        titulo: "Reinscripción completa",
        texto: "Ya tienes tu carga oficial de materias confirmada para este semestre.",
        disabled: true,
      },
    }[carga.estado];
  }

  return (
    <Panel titulo="Reinscripción Oficial">
      <div className="ri-acciones-grid">
        <Accion {...principal} disabled={principal.disabled || pendiente} />
        <div className="ri-acciones-sec">
          <Accion icono="imprimir" titulo="Imprimir carga" texto="Tu carga y horario en papel."
            disabled={carga.estado !== "FINALIZADA"} onClick={() => printPdf("/notificaciones/estudiante/horario.pdf")} />
          <Accion icono="actualizar" titulo="Actualizar horario" texto="Consulta de nuevo tu estado con el servidor."
            disabled={pendiente} onClick={onActualizar} />
        </div>
      </div>
    </Panel>
  );
}

function CargaMaterias({ carga }) {
  const grupos = carga.grupos.filter((grupo) => grupo.seleccionado)
    .sort((a, b) => a.materia.localeCompare(b.materia, "es"));
  const bloque = bloqueInscrito(carga);
  const colores = coloresDe(grupos);
  const titulo = `Carga de materias${bloque ? ` · Bloque ${bloque.clave}${bloque.nombre ? ` (${bloque.nombre})` : ""}` : ""}`;

  return (
    <Panel titulo={titulo}>
      <p className="ri-resumen">
        <span><strong>{grupos.length}</strong> materias</span>
        <span><strong>{grupos.length ? carga.creditos : 0}</strong> créditos</span>
      </p>
      {grupos.length === 0 ? (
        <div className="ri-carga-vacia">
          <strong>Aún no tienes materias inscritas.</strong>
          <span>Tu carga aparecerá aquí cuando te inscribas en un bloque.</span>
        </div>
      ) : <Calendario grupos={grupos} colores={colores} />}
    </Panel>
  );
}

/* ---------- Lógica de la cita ---------- */

function CargaPeriodo({ periodo, precarga, id, formulario }) {
  const { user } = useAuth();
  const [consulta, setConsulta] = useState(id ? null : precarga);
  const [pendiente, setPendiente] = useState(Boolean(id) || !precarga);
  const [error, setError] = useState("");
  const [dialogo, setDialogo] = useState(null);
  const [eligiendo, setEligiendo] = useState(false);
  const [reintento, setReintento] = useState(0);
  const endpoint = `/reinscripcion/${encodeURIComponent(periodo)}`;

  useEffect(() => {
    if (reintento === 0 && precarga && !id) return;
    const controlador = new AbortController();
    apiFetch(endpoint, { signal: controlador.signal })
      .then((carga) => {
        if (!controlador.signal.aborted) setConsulta({ carga, recibida: Date.now() });
      })
      .catch((fallo) => {
        if (!controlador.signal.aborted) {
          setConsulta(null);
          setError(mensajeError(fallo));
        }
      })
      .finally(() => {
        if (!controlador.signal.aborted) setPendiente(false);
      });
    return () => controlador.abort();
  }, [endpoint, id, precarga, reintento]);

  const carga = consulta?.carga;
  useEffect(() => {
    if (pendiente || !consulta) return;
    const { carga: actual, recibida } = consulta;
    const limite = { PENDIENTE: actual.inicio, ABIERTA: actual.fin }[actual.estado];
    if (!limite) return;
    const restante = Date.parse(limite) - Date.parse(actual.horaServidor) - (Date.now() - recibida);
    const timer = setTimeout(() => {
      setPendiente(true);
      setReintento((valor) => valor + 1);
    }, Math.min(Math.max(restante, 100), 2147483647));
    return () => clearTimeout(timer);
  }, [consulta, pendiente]);

  // La elección termina sola cuando la ventana deja de estar abierta (inscrito o vencida).
  const enEleccion = eligiendo && carga?.estado === "ABIERTA";
  useEffect(() => { window.scrollTo(0, 0); }, [enEleccion]);

  async function modificar(ruta, method, alTerminar) {
    setPendiente(true);
    setError("");
    try {
      const nuevaCarga = await apiFetch(endpoint + ruta, { method });
      setConsulta({ carga: nuevaCarga, recibida: Date.now() });
      setPendiente(false);
      alTerminar?.(nuevaCarga);
    } catch (fallo) {
      setDialogo({ titulo: "No se pudo completar", mensaje: mensajeError(fallo) });
      setReintento((valor) => valor + 1);
    }
  }

  function actualizar() {
    setError("");
    setPendiente(true);
    setReintento((valor) => valor + 1);
  }

  function inscribir(bloque) {
    setDialogo({
      titulo: `¿Inscribirte en el Bloque ${bloque.clave}?`,
      mensaje: <>
        <p>Quedarás inscrito en <strong>{bloque.grupos.length} materias ({bloque.creditos} créditos)</strong> con el horario de este bloque.</p>
        <p>Después ya no podrás cambiar de bloque.</p>
      </>,
      textoAceptar: "Sí, inscribirme",
      accion: () => modificar(`/bloques/${bloque.id}/inscribir`, "POST", () => setEligiendo(false)),
    });
  }

  const cerrar = () => setDialogo(null);
  const demo = PERIODOS_DEMO.includes(periodo) && Boolean(carga);
  const avisos = <>
    {pendiente && <p role="status" className="ri-nota">Actualizando…</p>}
    {error && <p role="alert" className="ri-nota ri-nota-error">{error}</p>}
  </>;
  const ventana = dialogo && (
    <Dialogo titulo={dialogo.titulo} mensaje={dialogo.mensaje} textoAceptar={dialogo.textoAceptar}
      onCancelar={dialogo.accion ? cerrar : undefined}
      onAceptar={() => { cerrar(); dialogo.accion?.(); }} />
  );

  if (enEleccion) {
    return <>
      <ElegirBloque carga={carga} recibida={consulta.recibida} pendiente={pendiente} demo={demo}
        onSalir={() => setEligiendo(false)} onInscribir={inscribir} />
      {ventana}
    </>;
  }

  return (
    <Portal formulario={formulario}>
      <div className="ri-carga" aria-busy={pendiente}>
        {avisos}
        {carga && <>
          <DatosAlumno carga={carga} periodo={periodo} alumno={user ? {
            nombre: user.nombre || "Ana Sofía Martínez López",
            control: user.numeroControl || user.username || "22280101",
            carrera: user.carrera || "INGENIERÍA EN SISTEMAS COMPUTACIONALES",
            especialidad: "TECNOLOGÍAS EMERGENTES",
            correo: user.email || `${user.numeroControl || user.username || "22280101"}@toluca.tecnm.mx`,
          } : ALUMNO_DEMO} />
          <PanelReinscripcion carga={carga} pendiente={pendiente} onActualizar={actualizar}
            onEntrar={() => setEligiendo(true)} />
          <CargaMaterias carga={carga} />
        </>}
      </div>
      {ventana}
    </Portal>
  );
}

function Reinscripcion() {
  const [seleccion, setSeleccion] = useState(null);
  const [periodo, setPeriodo] = useState("");
  const [demo, setDemo] = useState(null);

  useEffect(() => {
    const controlador = new AbortController();
    apiFetch(`/reinscripcion/${DEMO}`, { signal: controlador.signal })
      .then((carga) => {
        if (!controlador.signal.aborted) {
          const precarga = { carga, recibida: Date.now() };
          setDemo(precarga);
          setSeleccion((actual) => actual ?? { periodo: DEMO, precarga });
          setPeriodo((actual) => actual || DEMO);
        }
      })
      .catch(() => {});
    return () => controlador.abort();
  }, []);

  const formulario = (
    <form className="ri-periodo" onSubmit={(evento) => {
      evento.preventDefault();
      const valor = periodo.trim();
      if (valor) setSeleccion({ periodo: valor, precarga: valor === DEMO ? demo : null, id: Date.now() });
    }}>
      <label htmlFor="ri-periodo">Periodo</label>
      <input id="ri-periodo" name="periodo" value={periodo} required onChange={(evento) => setPeriodo(evento.target.value)} />
      <button type="submit" className="ri-btn ri-btn-sec">Consultar</button>
      {demo && <span className="ri-periodo-ayuda">Periodos de práctica: {PERIODOS_DEMO.join(", ")}</span>}
      {demo && PERIODOS_DEMO.includes(seleccion?.periodo) && <span className="ri-tag">Demostración</span>}
    </form>
  );

  if (!seleccion) return <Portal formulario={formulario} />;
  return <CargaPeriodo key={`${seleccion.periodo}-${seleccion.id ?? 0}`} {...seleccion} formulario={formulario} />;
}

export default Reinscripcion;

export const reinscripcionRoutes = [
  { path: "/reinscripcion", element: <Reinscripcion /> },
];
