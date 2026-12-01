import { useEffect, useState } from "react";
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

function mensajeError(error) {
  try {
    return JSON.parse(error.message).mensaje || "No se pudo completar la operación.";
  } catch {
    return "No se pudo conectar con el servicio de reinscripción.";
  }
}

function Grupos({ carga, editable, modificar }) {
  const [busqueda, setBusqueda] = useState("");
  const [soloSeleccionados, setSoloSeleccionados] = useState(false);
  const grupos = carga.grupos.filter((grupo) =>
    (!soloSeleccionados || grupo.seleccionado) &&
    `${grupo.materia} ${grupo.clave}`.toLocaleLowerCase("es-MX").includes(busqueda.trim().toLocaleLowerCase("es-MX"))
  );

  return (
    <section className="ri-panel">
      <h2>{carga.estado === "ABIERTA" ? "Oferta académica" : "Carga académica"}</h2>
      <div className="ri-panel-body">
        <div className="ri-toolbar">
          <div className="ri-tabs" aria-label="Filtrar grupos">
            <button type="button" aria-pressed={!soloSeleccionados} onClick={() => setSoloSeleccionados(false)}>Todos los grupos</button>
            <button type="button" aria-pressed={soloSeleccionados} onClick={() => setSoloSeleccionados(true)}>Mi selección</button>
          </div>
          <input type="search" aria-label="Buscar materia o grupo" placeholder="Buscar materia o grupo" value={busqueda}
            onChange={(evento) => setBusqueda(evento.target.value)} />
        </div>
        <div className="ri-table-scroll">
          <table>
            <thead><tr><th scope="col">Clave</th><th scope="col">Materia</th><th scope="col">Créditos</th><th scope="col">Cupo disponible</th><th scope="col">Acción</th></tr></thead>
            <tbody>
              {grupos.map((grupo) => (
                <tr key={grupo.id} className={grupo.seleccionado ? "ri-selected" : undefined}>
                  <td>{grupo.clave}</td><td>{grupo.materia}</td><td>{grupo.creditos}</td><td>{grupo.disponibles}</td>
                  <td>{carga.estado === "ABIERTA" ? (
                    <button type="button" className="ri-button ri-button-small"
                      aria-label={`${grupo.seleccionado ? "Quitar" : "Agregar"} ${grupo.materia}, grupo ${grupo.clave}`}
                      disabled={!editable || (!grupo.seleccionado && grupo.disponibles <= 0)}
                      onClick={() => modificar(`/grupos/${grupo.id}`, grupo.seleccionado ? "DELETE" : "PUT")}>
                      {grupo.seleccionado ? "Quitar" : "Agregar"}
                    </button>
                  ) : "Seleccionado"}</td>
                </tr>
              ))}
              {grupos.length === 0 && <tr><td colSpan={5} className="ri-empty">No hay grupos que mostrar.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="ri-footer">
          <span>{carga.grupos.filter((grupo) => grupo.seleccionado).length} grupos seleccionados</span>
          {carga.estado === "ABIERTA" && (
            <button type="button" className="ri-button ri-button-accent"
              disabled={!editable || carga.creditos < carga.creditosMin || carga.creditos > carga.creditosMax}
              onClick={() => {
                if (window.confirm("¿Deseas finalizar tu carga académica?")) modificar("/finalizar", "POST");
              }}>Finalizar carga</button>
          )}
        </div>
      </div>
    </section>
  );
}

function CargaPeriodo({ periodo, precarga, id }) {
  const [consulta, setConsulta] = useState(id ? null : precarga);
  const [pendiente, setPendiente] = useState(Boolean(id) || !precarga);
  const [error, setError] = useState("");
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

  async function modificar(ruta, method) {
    setPendiente(true);
    setError("");
    try {
      const nuevaCarga = await apiFetch(endpoint + ruta, { method });
      setConsulta({ carga: nuevaCarga, recibida: Date.now() });
      setPendiente(false);
    } catch (fallo) {
      setError(mensajeError(fallo));
      setReintento((valor) => valor + 1);
    }
  }

  const editable = carga?.estado === "ABIERTA" && !pendiente;
  const demo = periodo === DEMO && Boolean(precarga);
  return (
    <div aria-busy={pendiente}>
      {pendiente && <p role="status" className="ri-note">Actualizando carga…</p>}
      {error && <p role="alert" className="ri-note ri-error">{error}</p>}
      {carga && <>
        <section className="ri-panel">
          <h2>Detalle de la reinscripción</h2>
          <div className="ri-panel-body">
            <div className="ri-detail-top">
              <p className="ri-status" data-estado={carga.estado}>{estados[carga.estado]}</p>
              <div className="ri-actions">
                <button type="button" className="ri-button" disabled={pendiente} onClick={() => {
                  setError("");
                  setPendiente(true);
                  setReintento((valor) => valor + 1);
                }}>Actualizar</button>
                {demo && carga.estado !== "ABIERTA" && (
                  <button type="button" className="ri-button ri-button-primary" disabled={pendiente}
                    onClick={() => modificar("/reiniciar-demo", "POST")}>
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
        {(carga.estado === "ABIERTA" || carga.grupos.length > 0) &&
          <Grupos carga={carga} editable={editable} modificar={modificar} />}
      </>}
    </div>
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

  return (
    <div className="ri-page">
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
          {seleccion && <CargaPeriodo key={`${seleccion.periodo}-${seleccion.id ?? 0}`} {...seleccion} />}
        </main>
      </div>
    </div>
  );
}

export const reinscripcionRoutes = [
  { path: "/reinscripcion", element: <Reinscripcion /> },
];
