import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../../api/client";
import "./reinscripcion.css";

const DEMO = "DEMO";
const estados = {
  PENDIENTE: "Por iniciar",
  ABIERTA: "Ventana abierta",
  VENCIDA: "Ventana cerrada",
  FINALIZADA: "Carga finalizada",
};

const fecha = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short" });

const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

/* Días a mostrar: lunes a viernes, y sábado solo si algún grupo tiene clase ese día. */
function diasDe(grupos) {
  const total = grupos.some((grupo) => grupo.horario?.some((sesion) => sesion.dia === 6)) ? 6 : 5;
  return DIAS.slice(0, total).map((nombre, indice) => ({ nombre, dia: indice + 1 }));
}

const hora = (texto) => {
  const [h, m] = texto.split(":");
  return m === "00" ? String(Number(h)) : `${Number(h)}:${m}`;
};
const minutos = (texto) => {
  const [h, m] = texto.split(":").map(Number);
  return h * 60 + m;
};

function Horario({ grupo, dia }) {
  const sesion = grupo.horario?.find((item) => item.dia === dia);
  if (!sesion) return <span className="ri-sin-clase" aria-label="Sin clase">--</span>;
  return <>{hora(sesion.inicio)}-{hora(sesion.fin)}{sesion.aula && <span className="ri-aula">/{sesion.aula}</span>}</>;
}

function seCruzan(a, b) {
  return (a.horario ?? []).some((x) => (b.horario ?? []).some((y) =>
    x.dia === y.dia && minutos(x.inicio) < minutos(y.fin) && minutos(y.inicio) < minutos(x.fin)));
}

function mensajeError(error) {
  try {
    return JSON.parse(error.message).mensaje || "No se pudo completar la operación.";
  } catch {
    return "No se pudo conectar con el servicio de reinscripción.";
  }
}

function Dialogo({ titulo, mensaje, onAceptar, onCancelar }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialogo = ref.current;
    if (dialogo && !dialogo.open) dialogo.showModal();
  }, []);

  return (
    <dialog ref={ref} className="ri-dialog" aria-labelledby="ri-dialog-titulo"
      onCancel={(evento) => { evento.preventDefault(); (onCancelar ?? onAceptar)(); }}>
      <h2 id="ri-dialog-titulo">{titulo}</h2>
      <p>{mensaje}</p>
      <div className="ri-dialog-actions">
        {onCancelar && <button type="button" className="ri-button" onClick={onCancelar}>Cancelar</button>}
        <button type="button" className="ri-button ri-button-primary" autoFocus onClick={onAceptar}>Aceptar</button>
      </div>
    </dialog>
  );
}

/* Vista del portal: consulta de la cita antes de entrar a la sesión. */
function Portal({ formulario, children }) {
  return (
    <div className="ri-page ri-portal">
      <div className="ri-shell">
        <header className="ri-header">
          <div className="ri-mark" aria-hidden="true">ITT</div>
          <div><p>Tecnológico Nacional de México</p><p>Instituto Tecnológico de Toluca</p></div>
        </header>
        <main className="ri-main">
          <div className="ri-page-title">
            <p>Portal del estudiante</p>
            <h1>Reinscripción</h1>
          </div>
          {formulario}
          {children}
        </main>
      </div>
    </div>
  );
}

function CargaAcademica({ carga }) {
  const dias = diasDe(carga.grupos);
  return (
    <section className="ri-panel">
      <h2>Carga académica</h2>
      <div className="ri-panel-body">
        <div className="ri-table-scroll">
          <table>
            <thead><tr><th scope="col">Clave</th><th scope="col">Materia</th><th scope="col">Créditos</th>
              {dias.map(({ nombre }) => <th key={nombre} scope="col">{nombre}</th>)}</tr></thead>
            <tbody>
              {carga.grupos.map((grupo) => (
                <tr key={grupo.id}><td>{grupo.clave}</td><td>{grupo.materia}</td><td>{grupo.creditos}</td>
                  {dias.map(({ dia }) => <td key={dia} className="ri-hora"><Horario grupo={grupo} dia={dia} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="ri-footer">{carga.grupos.length} materias · {carga.creditos} créditos</p>
      </div>
    </section>
  );
}

/* Vista de la sesión de reinscripción: se muestra solo al entrar a la ventana abierta. */
function Sesion({ demo, onSalir, children }) {
  return (
    <div className="ri-page ri-sesion">
      <header className="ri-header">
        <div className="ri-brand">
          <div className="ri-mark" aria-hidden="true">ITT</div>
          <div className="ri-brand-text"><p>Tecnológico Nacional de México</p><p>Instituto Tecnológico de Toluca</p></div>
        </div>
        <h1>Sistema de reinscripciones</h1>
        <p className="ri-welcome">Bienvenido{demo && <><br /><strong>Cuenta de demostración</strong></>}</p>
      </header>
      <div className="ri-layout">
        <nav className="ri-nav" aria-label="Menú del alumno">
          <Link to="/alumno">Portal del alumno</Link>
          <Link to="/pagos">Pagos</Link>
          <button type="button" onClick={onSalir}>Salir</button>
        </nav>
        <main className="ri-main">{children}</main>
      </div>
    </div>
  );
}

function TiempoSesion({ carga, recibida }) {
  const desfase = Date.parse(carga.horaServidor) - recibida;
  const calcular = () => Math.max(0, Date.parse(carga.fin) - (Date.now() + desfase));
  const [restante, setRestante] = useState(calcular);

  useEffect(() => {
    const timer = setInterval(() => setRestante(calcular()), 1000);
    return () => clearInterval(timer);
  });

  const segundos = Math.ceil(restante / 1000);
  const texto = `${String(Math.floor(segundos / 60)).padStart(2, "0")}:${String(segundos % 60).padStart(2, "0")}`;
  return (
    <div className="ri-timer" data-urgente={segundos <= 300} role="timer" aria-live="off">
      <span>Tiempo de sesión</span>
      <strong>{texto}</strong>
    </div>
  );
}

function PanelTitulo({ children, extra }) {
  return (
    <div className="ri-tabbar">
      <h2 className="ri-tab">{children}</h2>
      {extra}
    </div>
  );
}

function razonImposible(grupo, carga, elegidos) {
  if (elegidos.some((elegido) => elegido.materia === grupo.materia)) return "Ya elegiste un grupo de esta materia.";
  if (grupo.disponibles <= 0) return "El grupo ya no tiene cupo disponible.";
  const cruce = elegidos.find((elegido) => seCruzan(elegido, grupo));
  if (cruce) return `El horario se cruza con ${cruce.materia} (grupo ${cruce.clave}).`;
  if (carga.creditos + grupo.creditos > carga.creditosMax) return "Agregar esta materia excede tu carga máxima de créditos.";
  return null;
}

function Oferta({ carga, editable, modificar, avisar }) {
  const [busqueda, setBusqueda] = useState("");
  const elegidos = carga.grupos.filter((grupo) => grupo.seleccionado);
  const dias = diasDe(carga.grupos);
  const termino = busqueda.trim().toLocaleLowerCase("es-MX");
  const grupos = carga.grupos.filter((grupo) =>
    `${grupo.materia} ${grupo.clave}`.toLocaleLowerCase("es-MX").includes(termino));

  return (
    <section className="ri-panel">
      <PanelTitulo extra={
        <input type="search" className="ri-search" aria-label="Buscar materia o grupo" placeholder="Buscar materia o grupo"
          value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)} />
      }>Materias</PanelTitulo>
      <div className="ri-table-scroll">
        <table>
          <thead><tr><th scope="col">Grupo</th><th scope="col">Materia</th><th scope="col">Créditos</th>
            {dias.map(({ nombre }) => <th key={nombre} scope="col">{nombre}</th>)}
            <th scope="col">Cupo</th><th scope="col"><span className="ri-sr">Acción</span></th></tr></thead>
          <tbody>
            {grupos.map((grupo) => {
              const razon = grupo.seleccionado ? null : razonImposible(grupo, carga, elegidos);
              return (
                <tr key={grupo.id} className={grupo.seleccionado ? "ri-selected" : undefined}>
                  <td>{grupo.clave}</td>
                  <td className="ri-materia">{grupo.materia}</td>
                  <td>{grupo.creditos}</td>
                  {dias.map(({ dia }) => <td key={dia} className="ri-hora"><Horario grupo={grupo} dia={dia} /></td>)}
                  <td>{grupo.disponibles}</td>
                  <td>
                    {grupo.seleccionado ? (
                      <button type="button" className="ri-button ri-button-quitar" disabled={!editable}
                        aria-label={`Quitar ${grupo.materia}, grupo ${grupo.clave}`}
                        onClick={() => modificar(`/grupos/${grupo.id}`, "DELETE")}>Quitar</button>
                    ) : razon ? (
                      <button type="button" className="ri-button ri-button-imposible" aria-disabled="true"
                        aria-label={`Imposible agregar ${grupo.materia}, grupo ${grupo.clave}: ${razon}`}
                        title={razon} onClick={() => avisar(razon)}>Imposible agregar</button>
                    ) : (
                      <button type="button" className="ri-button ri-button-agregar" disabled={!editable}
                        aria-label={`Agregar ${grupo.materia}, grupo ${grupo.clave}`}
                        onClick={() => modificar(`/grupos/${grupo.id}`, "PUT")}>Agregar</button>
                    )}
                  </td>
                </tr>
              );
            })}
            {grupos.length === 0 && <tr><td colSpan={5 + dias.length} className="ri-empty">No hay grupos que mostrar.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Seleccionadas({ carga, editable, modificar, confirmar }) {
  const elegidos = carga.grupos.filter((grupo) => grupo.seleccionado);
  const dias = diasDe(carga.grupos);
  const faltan = carga.creditosMin - carga.creditos;

  return (
    <section className="ri-panel">
      <PanelTitulo extra={<span className="ri-tab ri-tab-estado">Tu carga no está finalizada</span>}>
        Materias seleccionadas
      </PanelTitulo>
      <div className="ri-seleccion">
        <div className="ri-table-scroll">
          <table>
            <thead><tr><th scope="col">Grupo</th><th scope="col">Materia</th>
              {dias.map(({ nombre }) => <th key={nombre} scope="col">{nombre}</th>)}
              <th scope="col">Créditos</th><th scope="col"><span className="ri-sr">Acción</span></th></tr></thead>
            <tbody>
              {elegidos.map((grupo) => (
                <tr key={grupo.id}>
                  <td>{grupo.clave}</td>
                  <td className="ri-materia">{grupo.materia}</td>
                  {dias.map(({ dia }) => <td key={dia} className="ri-hora"><Horario grupo={grupo} dia={dia} /></td>)}
                  <td>{grupo.creditos}</td>
                  <td>
                    <button type="button" className="ri-button ri-button-quitar" disabled={!editable}
                      aria-label={`Quitar ${grupo.materia}, grupo ${grupo.clave}`}
                      onClick={() => modificar(`/grupos/${grupo.id}`, "DELETE")}>Quitar</button>
                  </td>
                </tr>
              ))}
              {elegidos.length === 0 && <tr><td colSpan={4 + dias.length} className="ri-empty">Aún no seleccionas materias.</td></tr>}
            </tbody>
          </table>
        </div>
        <aside className="ri-resumen" aria-label="Resumen de créditos">
          <dl>
            <div><dt>Carga mínima</dt><dd>{carga.creditosMin}</dd></div>
            <div><dt>Carga máxima</dt><dd>{carga.creditosMax}</dd></div>
            <div className="ri-resumen-total"><dt>Créditos seleccionados</dt><dd>{carga.creditos}</dd></div>
          </dl>
          <button type="button" className="ri-button ri-button-finalizar"
            disabled={!editable || faltan > 0 || carga.creditos > carga.creditosMax}
            onClick={() => confirmar("¿Deseas finalizar tu carga académica? Ya no podrás modificarla.",
              () => modificar("/finalizar", "POST"))}>Finalizar carga</button>
          {faltan > 0 && <p className="ri-hint">Te faltan {faltan} créditos para la carga mínima.</p>}
        </aside>
      </div>
    </section>
  );
}

function CargaPeriodo({ periodo, precarga, id, formulario }) {
  const [consulta, setConsulta] = useState(id ? null : precarga);
  const [pendiente, setPendiente] = useState(Boolean(id) || !precarga);
  const [error, setError] = useState("");
  const [dialogo, setDialogo] = useState(null);
  const [enSesion, setEnSesion] = useState(false);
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

  // La sesión termina sola cuando la ventana deja de estar abierta (finalizada o vencida).
  const sesion = enSesion && carga?.estado === "ABIERTA";
  useEffect(() => { window.scrollTo(0, 0); }, [sesion]);

  async function modificar(ruta, method, entrar = false) {
    setPendiente(true);
    setError("");
    try {
      const nuevaCarga = await apiFetch(endpoint + ruta, { method });
      setConsulta({ carga: nuevaCarga, recibida: Date.now() });
      setPendiente(false);
      if (entrar) setEnSesion(true);
    } catch (fallo) {
      setDialogo({ titulo: "Error", mensaje: mensajeError(fallo) });
      setReintento((valor) => valor + 1);
    }
  }

  function actualizar() {
    setError("");
    setPendiente(true);
    setReintento((valor) => valor + 1);
  }

  const cerrar = () => setDialogo(null);
  const editable = carga?.estado === "ABIERTA" && !pendiente;
  const demo = periodo === DEMO && Boolean(precarga);
  const avisos = <>
    {pendiente && <p role="status" className="ri-note">Actualizando carga…</p>}
    {error && <p role="alert" className="ri-note ri-error">{error}</p>}
  </>;
  const ventana = dialogo && (
    <Dialogo titulo={dialogo.titulo} mensaje={dialogo.mensaje}
      onCancelar={dialogo.accion ? cerrar : undefined}
      onAceptar={() => { cerrar(); dialogo.accion?.(); }} />
  );

  if (sesion) {
    return (
      <Sesion demo={demo} onSalir={() => setEnSesion(false)}>
        <div className="ri-carga" aria-busy={pendiente}>
          {avisos}
          <section className="ri-info" aria-label="Datos de la cita">
            <dl>
              <div><dt>Periodo</dt><dd>{periodo}</dd></div>
              <div><dt>Estado</dt><dd><span className="ri-status">{estados[carga.estado]}</span></dd></div>
              <div><dt>Inicio de cita</dt><dd>{fecha.format(new Date(carga.inicio))}</dd></div>
              <div><dt>Fin de la ventana</dt><dd>{fecha.format(new Date(carga.fin))}</dd></div>
            </dl>
            <div className="ri-actions">
              <button type="button" className="ri-button" disabled={pendiente} onClick={actualizar}>Actualizar</button>
              <TiempoSesion carga={carga} recibida={consulta.recibida} />
            </div>
          </section>
          <Oferta carga={carga} editable={editable} modificar={modificar}
            avisar={(mensaje) => setDialogo({ titulo: "Imposible agregar", mensaje })} />
          <Seleccionadas carga={carga} editable={editable} modificar={modificar}
            confirmar={(mensaje, accion) => setDialogo({ titulo: "Confirmar", mensaje, accion })} />
        </div>
        {ventana}
      </Sesion>
    );
  }

  return (
    <Portal formulario={formulario}>
      <div aria-busy={pendiente}>
        {avisos}
        {carga && <>
          <section className="ri-panel">
            <h2>Detalle de la reinscripción</h2>
            <div className="ri-panel-body">
              <div className="ri-detail-top">
                <p className="ri-status" data-estado={carga.estado}>{estados[carga.estado]}</p>
                <div className="ri-actions">
                  <button type="button" className="ri-button" disabled={pendiente} onClick={actualizar}>Actualizar</button>
                  {carga.estado === "ABIERTA" && (
                    <button type="button" className="ri-button ri-button-primary" disabled={pendiente}
                      onClick={() => setEnSesion(true)}>Entrar a la reinscripción</button>
                  )}
                  {demo && carga.estado !== "ABIERTA" && (
                    <button type="button" className="ri-button ri-button-primary" disabled={pendiente}
                      onClick={() => modificar("/reiniciar-demo", "POST", true)}>
                      {carga.estado === "FINALIZADA" ? "Nueva práctica" : "Iniciar práctica"}
                    </button>
                  )}
                </div>
              </div>
              <dl className="ri-details">
                <div><dt>Inicio de cita</dt><dd>{fecha.format(new Date(carga.inicio))}</dd></div>
                <div><dt>Fin de la ventana</dt><dd>{fecha.format(new Date(carga.fin))}</dd></div>
                <div><dt>Créditos seleccionados</dt><dd><strong>{carga.creditos}</strong> / {carga.creditosMax}</dd></div>
                <div><dt>Mínimo requerido</dt><dd>{carga.creditosMin} créditos</dd></div>
              </dl>
            </div>
          </section>
          {carga.estado !== "ABIERTA" && carga.grupos.length > 0 && <CargaAcademica carga={carga} />}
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
    <form className="ri-period" onSubmit={(evento) => {
      evento.preventDefault();
      const valor = periodo.trim();
      if (valor) setSeleccion({ periodo: valor, precarga: valor === DEMO ? demo : null, id: Date.now() });
    }}>
      <div className="ri-period-field">
        <label htmlFor="ri-periodo">Periodo académico</label>
        <input id="ri-periodo" name="periodo" value={periodo} required onChange={(evento) => setPeriodo(evento.target.value)} />
      </div>
      <button type="submit" className="ri-button ri-button-primary">Consultar cita</button>
      {seleccion?.precarga && <span className="ri-demo">Demostración local</span>}
    </form>
  );

  if (!seleccion) return <Portal formulario={formulario} />;
  return <CargaPeriodo key={`${seleccion.periodo}-${seleccion.id ?? 0}`} {...seleccion} formulario={formulario} />;
}

export const reinscripcionRoutes = [
  { path: "/reinscripcion", element: <Reinscripcion /> },
];
