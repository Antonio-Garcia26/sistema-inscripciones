import { useEffect, useRef, useState } from "react";
import { estados, fecha, fechaLocal, moneda, solicitudes } from "../solicitudes/servicio";
import { DetalleCaso, Estado, Marco, Vacio } from "../solicitudes/Portal";
import s from "../solicitudes/Solicitudes.module.css";

const endpoint = "/coordinacion/casos";
const tipos = { caso: "Caso crítico", factura: "Factura", orden: "Orden de pago" };

function registrosDe({ casos, facturas, ordenes }) {
  return [
    ...casos.map((item) => ({ ...item, tipo: "caso", titulo: item.asunto, fechaRegistro: item.creado_en })),
    ...facturas.map((item) => ({ ...item, tipo: "factura", titulo: "Solicitud de factura", fechaRegistro: item.creada_en })),
    ...ordenes.map((item) => ({ ...item, folio: item.id, tipo: "orden", titulo: item.concepto || "Orden de pago",
      fechaRegistro: item.creada_en, estado: item.vigente ? "VIGENTE" : "VENCIDA" })),
  ].sort((a, b) => new Date(b.fechaRegistro) - new Date(a.fechaRegistro));
}
const filtros = [
  ["RECIBIDO", "Recibidos"], ["SIN_HORARIO", "Sin horario"],
  ["EN_REVISION", "En revisión"], ["RESUELTO", "Resueltos"],
];
const coincide = (caso, filtro) => !filtro || (filtro === "SIN_HORARIO"
  ? caso.estado !== "RESUELTO" && !caso.cita_inicio : caso.estado === filtro);

const turnos = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

function FormularioHorario({ caso, ocupado, guardar }) {
  const [dia, tiempo] = caso.cita_inicio ? fechaLocal(caso.cita_inicio).split("T") : ["", ""];
  const hoy = fechaLocal(new Date()).split("T")[0];
  return <form onSubmit={(e) => {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    guardar(`${datos.get("dia")}T${datos.get("hora")}`);
  }}>
    <fieldset className={s.horario}>
      <legend>{caso.cita_inicio ? "Reprogramar atención" : "Asignar horario de atención"}</legend>
      <div>
        <label>Fecha<input type="date" name="dia" required min={hoy} defaultValue={dia} /></label>
        <label>Hora de inicio<select name="hora" required defaultValue={tiempo}>
          <option value="" disabled>Selecciona una hora</option>
          {turnos.map((turno) => <option value={turno} key={turno}>{turno}</option>)}
        </select></label>
      </div>
      <small className={s.ayuda}>Bloque de 30 minutos, hora del centro de México.</small>
    </fieldset>
    <button className={caso.cita_inicio ? s.secundario : s.primario} disabled={ocupado}>
      {ocupado ? "Guardando…" : caso.cita_inicio ? "Guardar nuevo horario" : "Confirmar horario"}
    </button>
  </form>;
}

export default function Coordinacion() {
  const [pestana, setPestana] = useState("solicitudes"); // 'solicitudes' | 'nuevo-alumno'
  const [bandeja, setBandeja] = useState({ casos: [], facturas: [], ordenes: [] });
  const { casos } = bandeja;
  const [tipo, setTipo] = useState("");
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [filtro, setFiltro] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [seleccion, setSeleccion] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [revision, setRevision] = useState(0);
  const dialogo = useRef(null);

  // Estados para Registro de Alumno
  const [carreras, setCarreras] = useState([]);
  const [formAlumno, setFormAlumno] = useState({
    numeroControl: "",
    nombre: "",
    apellidoPaterno: "",
    apellidoMaterno: "",
    idCarrera: "",
    semestreActual: 1,
    promedioGeneral: "85.00",
    password: "Demo1234!",
  });
  const [registroExito, setRegistroExito] = useState(null);
  const [registroError, setRegistroError] = useState("");
  const [registrando, setRegistrando] = useState(false);

  useEffect(() => {
    fetch("/api/alumnos/gestion/carreras", {
      headers: { Authorization: `Bearer ${localStorage.getItem("token") || ""}` },
    })
      .then((r) => r.ok ? r.json() : [])
      .then((data) => {
        setCarreras(data);
        if (data.length > 0 && !formAlumno.idCarrera) {
          setFormAlumno((prev) => ({ ...prev, idCarrera: data[0].id_carrera }));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    solicitudes("/coordinacion/bandeja", "GET", undefined, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setBandeja(data); })
      .catch((e) => { if (!controller.signal.aborted) setError(e.message); })
      .finally(() => { if (!controller.signal.aborted) setCargando(false); });
    return () => controller.abort();
  }, [revision]);

  const caso = casos.find((item) => item.folio === seleccion);
  function abrir(folio) {
    setSeleccion(folio); setError("");
    dialogo.current.showModal();
    requestAnimationFrame(() => dialogo.current.querySelector("h2")?.focus());
  }
  function cerrar() {
    dialogo.current.close(); setSeleccion(null); setError("");
  }
  async function atender(evento, estado) {
    evento.preventDefault();
    setOcupado(true); setError(""); setMensaje("");
    const respuesta = new FormData(evento.currentTarget).get("respuesta");
    try {
      const actualizado = await solicitudes(endpoint + "/" + caso.folio, "PATCH", { estado, respuesta, version: caso.version });
      actualizarCaso(actualizado);
      setMensaje(estado === "RESUELTO" ? "Caso resuelto. El alumno puede consultar tu respuesta." : "Caso marcado en revisión.");
      if (estado === "RESUELTO") cerrar();
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(false);
    }
  }

  async function guardarHorario(inicio) {
    setOcupado(true); setError(""); setMensaje("");
    try {
      const actualizado = await solicitudes(endpoint + "/" + caso.folio + "/horario", "PATCH", {
        inicio, version: caso.version,
      });
      actualizarCaso(actualizado);
      setMensaje(`Horario confirmado para el folio ${caso.folio}.`);
      cerrar();
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(false);
    }
  }

  function actualizarCaso(actualizado) {
    setBandeja((anterior) => ({
      ...anterior, casos: anterior.casos.map((item) => item.folio === actualizado.folio ? actualizado : item),
    }));
  }

  const termino = busqueda.trim().toLocaleLowerCase("es-MX");
  const total = casos.length + bandeja.facturas.length + bandeja.ordenes.length;
  const visibles = registrosDe(bandeja).filter((item) =>
    (!tipo || item.tipo === tipo) && (!filtro || (item.tipo === "caso" && coincide(item, filtro))) &&
    [item.folio, item.alumno_nombre, item.alumno_matricula, item.titulo, item.pago_id, item.referencia]
      .some((valor) => String(valor ?? "").toLocaleLowerCase("es-MX").includes(termino))
  );

  async function registrarNuevoAlumno(e) {
    e.preventDefault();
    setRegistroError("");
    setRegistroExito(null);
    setRegistrando(true);
    try {
      const res = await fetch("/api/alumnos/gestion/registrar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
        },
        body: JSON.stringify({
          ...formAlumno,
          idCarrera: Number(formAlumno.idCarrera),
          semestreActual: Number(formAlumno.semestreActual),
          promedioGeneral: parseFloat(formAlumno.promedioGeneral),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.error || "No se pudo registrar el estudiante.");
      }

      setRegistroExito(data);
      setFormAlumno({
        numeroControl: "",
        nombre: "",
        apellidoPaterno: "",
        apellidoMaterno: "",
        idCarrera: carreras[0]?.id_carrera || "",
        semestreActual: 1,
        promedioGeneral: "85.00",
        password: "Demo1234!",
      });
    } catch (err) {
      setRegistroError(err.message);
    } finally {
      setRegistrando(false);
    }
  }

  return <Marco zona="Coordinación">
    <section className={s.hero}><div><p>Servicios escolares</p><h1>Panel de coordinación</h1>
      <p>Gestión de estudiantes, solicitudes académicas y atención a casos críticos.</p></div></section>

    {/* Selector de pestañas */}
    <div style={{ display: "flex", gap: "10px", margin: "16px 0" }}>
      <button
        type="button"
        className={pestana === "solicitudes" ? s.primario : s.secundario}
        onClick={() => setPestana("solicitudes")}
      >
        Bandeja de solicitudes
      </button>
      <button
        type="button"
        className={pestana === "nuevo-alumno" ? s.primario : s.secundario}
        onClick={() => setPestana("nuevo-alumno")}
      >
        + Registrar nuevo alumno
      </button>
    </div>

    {pestana === "nuevo-alumno" && (
      <section className={s.panel} aria-labelledby="form-nuevo-alumno">
        <header className={s.fila}>
          <h2 id="form-nuevo-alumno">Alta Oficial de Nuevo Alumno</h2>
        </header>
        <p style={{ fontSize: "0.88rem", color: "#64748b", marginBottom: "16px" }}>
          Al registrar al estudiante se creará automáticamente su cuenta institucional, expediente escolar y su cita activa de reinscripción por bloques para el periodo vigente.
        </p>

        {registroExito && (
          <div style={{ padding: "12px 16px", borderRadius: "8px", background: "#ecfdf5", border: "1px solid #a7f3d0", color: "#065f46", marginBottom: "16px" }}>
            <h4 style={{ margin: "0 0 4px", fontWeight: "bold" }}>¡Estudiante registrado con éxito!</h4>
            <p style={{ margin: "0 0 2px", fontSize: "0.85rem" }}><strong>No. Control:</strong> {registroExito.numeroControl} · <strong>Nombre:</strong> {registroExito.nombreCompleto}</p>
            <p style={{ margin: "0 0 2px", fontSize: "0.85rem" }}><strong>Carrera:</strong> {registroExito.carrera} · <strong>Semestre:</strong> {registroExito.semestre}° · <strong>Promedio:</strong> {registroExito.promedio}</p>
            <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "#047857" }}>{registroExito.mensaje}</p>
          </div>
        )}

        {registroError && (
          <div style={{ padding: "12px 16px", borderRadius: "8px", background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", marginBottom: "16px" }}>
            <strong>Error:</strong> {registroError}
          </div>
        )}

        <form onSubmit={registrarNuevoAlumno} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
          <div>
            <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "bold", marginBottom: "4px" }}>
              Número de Control *
            </label>
            <input
              type="text"
              required
              placeholder="Ej. 22280300"
              value={formAlumno.numeroControl}
              onChange={(e) => setFormAlumno({ ...formAlumno, numeroControl: e.target.value.toUpperCase() })}
              style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "bold", marginBottom: "4px" }}>
              Nombre(s) *
            </label>
            <input
              type="text"
              required
              placeholder="Ej. Juan Carlos"
              value={formAlumno.nombre}
              onChange={(e) => setFormAlumno({ ...formAlumno, nombre: e.target.value })}
              style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "bold", marginBottom: "4px" }}>
              Apellido Paterno *
            </label>
            <input
              type="text"
              required
              placeholder="Ej. García"
              value={formAlumno.apellidoPaterno}
              onChange={(e) => setFormAlumno({ ...formAlumno, apellidoPaterno: e.target.value })}
              style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "bold", marginBottom: "4px" }}>
              Apellido Materno
            </label>
            <input
              type="text"
              placeholder="Ej. Mendoza"
              value={formAlumno.apellidoMaterno}
              onChange={(e) => setFormAlumno({ ...formAlumno, apellidoMaterno: e.target.value })}
              style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "bold", marginBottom: "4px" }}>
              Carrera *
            </label>
            <select
              required
              value={formAlumno.idCarrera}
              onChange={(e) => setFormAlumno({ ...formAlumno, idCarrera: e.target.value })}
              style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
            >
              {carreras.map((c) => (
                <option key={c.id_carrera} value={c.id_carrera}>
                  {c.siglas} — {c.nombre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "bold", marginBottom: "4px" }}>
              Semestre Actual (1 al 9) *
            </label>
            <input
              type="number"
              min="1"
              max="9"
              required
              value={formAlumno.semestreActual}
              onChange={(e) => setFormAlumno({ ...formAlumno, semestreActual: e.target.value })}
              style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "bold", marginBottom: "4px" }}>
              Promedio General (0 a 100) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="100"
              required
              value={formAlumno.promedioGeneral}
              onChange={(e) => setFormAlumno({ ...formAlumno, promedioGeneral: e.target.value })}
              style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "bold", marginBottom: "4px" }}>
              Contraseña de Acceso *
            </label>
            <input
              type="text"
              required
              value={formAlumno.password}
              onChange={(e) => setFormAlumno({ ...formAlumno, password: e.target.value })}
              style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
            />
          </div>

          <div style={{ gridColumn: "1 / -1", marginTop: "12px", display: "flex", gap: "10px" }}>
            <button type="submit" className={s.primario} disabled={registrando}>
              {registrando ? "Registrando alumno…" : "Guardar y activar alumno"}
            </button>
            <button
              type="button"
              className={s.secundario}
              onClick={() => {
                setFormAlumno({
                  numeroControl: "",
                  nombre: "",
                  apellidoPaterno: "",
                  apellidoMaterno: "",
                  idCarrera: carreras[0]?.id_carrera || "",
                  semestreActual: 1,
                  promedioGeneral: "85.00",
                  password: "Demo1234!",
                });
                setRegistroError("");
                setRegistroExito(null);
              }}
            >
              Limpiar formulario
            </button>
          </div>
        </form>
      </section>
    )}

    {pestana === "solicitudes" && <>
    <section className={s.seccion} aria-label="Indicadores de casos">
      <div className={s.estadisticas}>
        {filtros.map(([clave, nombre]) => <button key={clave} className={s.estadistica} aria-pressed={filtro === clave}
          onClick={() => {
            const siguiente = filtro === clave ? "" : clave;
            setFiltro(siguiente); setTipo(siguiente ? "caso" : "");
          }}><span>{nombre}</span>
          <strong>{cargando ? "—" : casos.filter((item) => coincide(item, clave)).length}</strong></button>)}
      </div>
    </section>
    <section className={s.panel} aria-labelledby="e4-bandeja">
      <header className={s.fila}><h2 id="e4-bandeja">Bandeja de solicitudes</h2><button className={s.secundario} disabled={cargando || ocupado}
        onClick={() => { setError(""); setCargando(true); setRevision((valor) => valor + 1); }}>Actualizar bandeja</button></header>
      <div className={s.barra}>
        <label>Buscar<input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Folio, estudiante, asunto o referencia" /></label>
        <label>Tipo de trámite<select value={tipo} onChange={(e) => { setTipo(e.target.value); setFiltro(""); }}>
          <option value="">Todos</option>
          {Object.entries(tipos).map(([clave, nombre]) => <option key={clave} value={clave}>{nombre}</option>)}
        </select></label>
        {tipo === "caso" && <label>Estado del caso<select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
          <option value="">Todos</option>
          {filtros.map(([clave, nombre]) => <option key={clave} value={clave}>{nombre}</option>)}
        </select></label>}
      </div>
      {mensaje && <p className={s.exito} role="status">{mensaje}</p>}
      {error && !seleccion && <p className={s.error} role="alert">{error}</p>}
      {cargando && <p className={s.carga} role="status">Cargando solicitudes…</p>}
      {!cargando && !error && !visibles.length && (total === 0
        ? <Vacio titulo="Aún no hay solicitudes" detalle="Los trámites que registren los estudiantes aparecerán aquí." />
        : <Vacio titulo="No se encontraron solicitudes" detalle="Prueba con otro término o cambia el filtro de trámite." />)}
      {visibles.length > 0 && <div className={s.tablaScroll} tabIndex={0} role="region" aria-label="Tabla de solicitudes">
        <table className={s.tabla}><thead><tr><th scope="col">Trámite</th><th scope="col">Estudiante</th><th scope="col">Estado</th><th scope="col">Detalle</th><th scope="col">Acción</th></tr></thead>
          <tbody>{visibles.map((item) => <tr key={`${item.tipo}:${item.folio}`}>
            <td><small>{tipos[item.tipo]} · {fecha(item.fechaRegistro)}</small><strong>{item.titulo}</strong><small>{item.folio}</small></td>
            <td>{item.alumno_nombre}<small>{item.alumno_matricula}</small></td>
            <td><Estado valor={item.estado} /></td>
            <td>{item.tipo === "caso" && (item.cita_inicio ? fecha(item.cita_inicio) : "Sin horario")}
              {item.tipo === "factura" && <>Pago {item.pago_id}</>}
              {item.tipo === "orden" && <>{moneda(item.monto_centavos, item.moneda)}<small>{item.referencia}</small><small>Vence {fecha(item.vence_en)}</small></>}
            </td>
            <td>{item.tipo === "caso" && <button className={s.secundario} aria-label={`Abrir caso ${item.asunto}`} onClick={() => abrir(item.folio)}>Abrir</button>}</td>
          </tr>)}</tbody></table>
      </div>}
    </section>
    <dialog className={s.dialogo} ref={dialogo} onCancel={cerrar} aria-labelledby="e4-detalle">
      {caso && <div className={s.dialogoContenido}>
        <header className={s.fila}><h2 id="e4-detalle" tabIndex={-1}>{caso.asunto}</h2><button className={s.secundario} disabled={ocupado} onClick={cerrar}>Cerrar</button></header>
        <p className={s.bajada}>{caso.alumno_nombre} · {caso.alumno_matricula} · {caso.folio}</p>
        <Estado valor={caso.estado} />
        <DetalleCaso caso={caso} />
        {error && <p className={s.error} role="alert">{error}</p>}
        {caso.estado !== "RESUELTO" && <FormularioHorario key={`${caso.folio}:${caso.version}`}
          caso={caso} ocupado={ocupado || cargando} guardar={guardarHorario} />}
        {caso.estado === "EN_REVISION" && caso.cita_inicio && <form onSubmit={(e) => atender(e, "RESUELTO")}>
          <label>Respuesta al estudiante<textarea name="respuesta" rows={4} required maxLength={2000} /></label>
          <button className={s.primario} disabled={ocupado}>{ocupado ? "Guardando…" : "Resolver y enviar respuesta"}</button>
        </form>}
        {caso.estado === "RESUELTO" && <p className={s.ayuda}>{estados.RESUELTO} · {fecha(caso.actualizado_en)}</p>}
      </div>}
    </dialog>
    </>}
  </Marco>;
}
