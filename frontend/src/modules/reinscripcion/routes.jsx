import { useEffect, useRef, useState } from "react";
import { apiFetch } from "../../api/client";
import "./reinscripcion.css";

const DEMO = "DEMO";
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
      <div className="ri-brand">
        <div className="ri-mark" aria-hidden="true">ITT</div>
        <div><p>Tecnológico Nacional de México</p><p>Instituto Tecnológico de Toluca</p></div>
      </div>
      {children}
    </header>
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
      <div className="ri-bloque-top">
        <span className="ri-bloque-letra" aria-hidden="true">{bloque.clave}</span>
        <div>
          <h3>Bloque {bloque.clave}</h3>
          {bloque.nombre && <p>{bloque.nombre}</p>}
        </div>
        {elegido && <span className="ri-check" aria-hidden="true">✓</span>}
      </div>
      <Calendario grupos={bloque.grupos} colores={colores} mini />
      <dl className="ri-bloque-datos">
        <div><dt>Horario</dt><dd>{bloque.desde !== null ? `${textoHora(bloque.desde)} a ${textoHora(bloque.hasta)}` : "—"}</dd></div>
        <div><dt>Lugares</dt><dd>
          {lleno ? <span className="ri-tag ri-tag-lleno">Lleno</span>
            : bloque.lugares <= POCOS_LUGARES ? <span className="ri-tag ri-tag-pocos">Quedan {bloque.lugares}</span>
            : bloque.lugares}
        </dd></div>
      </dl>
      <button type="button" className={elegido ? "ri-btn ri-btn-pri" : "ri-btn ri-btn-sec"} disabled={lleno}
        aria-pressed={elegido} onClick={(evento) => { evento.stopPropagation(); onElegir(); }}>
        {lleno ? "Sin lugares" : elegido ? "Seleccionado" : "Ver este bloque"}
      </button>
      {motivo && !lleno && <p className="ri-aviso-mini">{motivo}</p>}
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
        <div className="ri-titulo">
          <div>
            <p className="ri-eyebrow">Reinscripción{demo && " · Demostración"}</p>
            <h1>Elige tu bloque</h1>
            <p className="ri-lead">Todos los bloques tienen las mismas materias de tu semestre. Solo cambia el horario: elige el que mejor te acomode.</p>
          </div>
          <button type="button" className="ri-btn ri-btn-link" onClick={onSalir}>Salir</button>
        </div>

        <ol className="ri-pasos" aria-label="Pasos">
          <li data-estado={paso === 1 ? "actual" : "hecho"}><span>1</span>Elige un bloque</li>
          <li data-estado={paso === 2 ? "actual" : undefined}><span>2</span>Revisa tu horario</li>
          <li><span>3</span>Confirma</li>
        </ol>

        {bloques.length === 0
          ? <p className="ri-nota">No hay bloques disponibles para este periodo.</p>
          : <div className="ri-bloques">
              {bloques.map((bloque) => (
                <TarjetaBloque key={bloque.id} bloque={bloque} colores={colores} elegido={bloque.id === elegidoId}
                  motivo={motivoDe(bloque)} onElegir={() => elegir(bloque)} />
              ))}
            </div>}

        {elegido && (
          <section ref={detalleRef} className="ri-detalle" aria-labelledby="ri-detalle-titulo">
            <div className="ri-detalle-cabeza">
              <div>
                <h2 id="ri-detalle-titulo">Bloque {elegido.clave}{elegido.nombre && ` · ${elegido.nombre}`}</h2>
                <p>{elegido.grupos.length} materias · {elegido.creditos} créditos · {elegido.lugares} lugares disponibles</p>
              </div>
            </div>
            <Calendario grupos={elegido.grupos} colores={colores} />
            <h3 className="ri-subtitulo">Materias incluidas</h3>
            <ListaMaterias grupos={elegido.grupos} colores={colores} />
            <div className="ri-confirmar">
              {motivo
                ? <p className="ri-aviso">{motivo} Elige otro bloque o acude a Servicios Escolares.</p>
                : <p className="ri-muted">Al confirmar quedarás inscrito en las {elegido.grupos.length} materias de este bloque. Ya no podrás cambiarlo.</p>}
              <button type="button" className="ri-btn ri-btn-ok ri-btn-grande" disabled={pendiente || Boolean(motivo) || elegido.lugares <= 0}
                onClick={() => onInscribir(elegido)}>
                Inscribirme en el Bloque {elegido.clave}
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

/* ---------- Vista: portal ---------- */

function Portal({ formulario, children }) {
  return (
    <div className="ri-page">
      <Encabezado />
      <main className="ri-shell">
        <div className="ri-titulo">
          <div>
            <p className="ri-eyebrow">Portal del estudiante</p>
            <h1>Reinscripción</h1>
          </div>
        </div>
        {formulario}
        {children}
      </main>
    </div>
  );
}

function bloqueInscrito(carga) {
  const elegidos = new Set(carga.grupos.filter((grupo) => grupo.seleccionado).map((grupo) => grupo.id));
  return (carga.bloques ?? []).find((bloque) =>
    bloque.grupos.length === elegidos.size && bloque.grupos.every((id) => elegidos.has(id)));
}

function EstadoCita({ carga, demo, pendiente, onEntrar, onPractica, onActualizar }) {
  const fin = hora.format(new Date(carga.fin));
  const contenido = {
    PENDIENTE: { tono: "info", titulo: "Tu turno aún no empieza",
      texto: `Podrás elegir tu bloque a partir del ${fecha.format(new Date(carga.inicio))}.` },
    ABIERTA: { tono: "ok", titulo: "¡Es tu turno!",
      texto: `Tienes hasta las ${fin} para elegir tu bloque.` },
    VENCIDA: { tono: "error", titulo: "Tu turno terminó",
      texto: "No elegiste un bloque a tiempo. Acude a Servicios Escolares." },
    FINALIZADA: { tono: "ok", titulo: "Inscripción completa", texto: "Este es tu horario para el semestre." },
  }[carga.estado];

  return (
    <section className="ri-estado" data-tono={contenido.tono}>
      <div>
        <h2>{contenido.titulo}</h2>
        <p>{contenido.texto}</p>
      </div>
      <div className="ri-acciones">
        <button type="button" className="ri-btn ri-btn-sec" disabled={pendiente} onClick={onActualizar}>Actualizar</button>
        {carga.estado === "ABIERTA" &&
          <button type="button" className="ri-btn ri-btn-pri" disabled={pendiente} onClick={onEntrar}>Elegir mi bloque</button>}
        {demo && carga.estado !== "ABIERTA" &&
          <button type="button" className="ri-btn ri-btn-pri" disabled={pendiente} onClick={onPractica}>
            {carga.estado === "FINALIZADA" ? "Nueva práctica" : "Iniciar práctica"}
          </button>}
      </div>
    </section>
  );
}

function MiHorario({ carga }) {
  const grupos = carga.grupos.filter((grupo) => grupo.seleccionado)
    .sort((a, b) => a.materia.localeCompare(b.materia, "es"));
  if (grupos.length === 0) return null;
  const bloque = bloqueInscrito(carga);
  const colores = coloresDe(grupos);
  return (
    <section className="ri-detalle">
      <div className="ri-detalle-cabeza">
        <div>
          <h2>Mi horario{bloque && ` · Bloque ${bloque.clave}${bloque.nombre ? ` (${bloque.nombre})` : ""}`}</h2>
          <p>{grupos.length} materias · {carga.creditos} créditos</p>
        </div>
        <button type="button" className="ri-btn ri-btn-sec" onClick={() => window.print()}>Imprimir</button>
      </div>
      <Calendario grupos={grupos} colores={colores} />
      <h3 className="ri-subtitulo">Materias</h3>
      <ListaMaterias grupos={grupos} colores={colores} />
    </section>
  );
}

/* ---------- Lógica de la cita ---------- */

function CargaPeriodo({ periodo, precarga, id, formulario }) {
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
  const demo = periodo === DEMO && Boolean(precarga);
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
          <EstadoCita carga={carga} demo={demo} pendiente={pendiente} onActualizar={actualizar}
            onEntrar={() => setEligiendo(true)}
            onPractica={() => modificar("/reiniciar-demo", "POST", () => setEligiendo(true))} />
          {carga.estado !== "ABIERTA" && <MiHorario carga={carga} />}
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
      {seleccion?.precarga && <span className="ri-tag">Demostración</span>}
    </form>
  );

  if (!seleccion) return <Portal formulario={formulario} />;
  return <CargaPeriodo key={`${seleccion.periodo}-${seleccion.id ?? 0}`} {...seleccion} formulario={formulario} />;
}

export const reinscripcionRoutes = [
  { path: "/reinscripcion", element: <Reinscripcion /> },
];
