import { useEffect, useRef, useState } from "react";
import { fecha, solicitudes } from "./servicio";
import { DetalleCaso, Estado, Icono, Marco, Vacio } from "./Portal";
import Factura from "./Factura";
import Voucher from "./Voucher";
import Orden from "./Orden";
import s from "./Solicitudes.module.css";

const tramites = [
  { id: "orden", titulo: "Orden de pago", texto: "Genera tu referencia y descarga la orden en PDF.", accion: "Consultar adeudos" },
  { id: "factura", titulo: "Solicitud de factura", texto: "Registra tus datos fiscales para un pago conciliado.", accion: "Solicitar factura" },
  { id: "caso", titulo: "Caso crítico", texto: "Reporta una incidencia y sigue la respuesta de coordinación.", accion: "Registrar un caso" },
];

function FormularioCaso({ enviar, ocupado }) {
  const [asunto, setAsunto] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [tocados, setTocados] = useState({});
  const errorAsunto = Boolean(tocados.asunto && !asunto.trim());
  const errorDescripcion = Boolean(tocados.descripcion && !descripcion.trim());
  return <form className={s.formaCorta} onSubmit={(e) => {
    e.preventDefault();
    if (!asunto.trim() || !descripcion.trim()) {
      setTocados({ asunto: true, descripcion: true });
      return;
    }
    enviar("/casos", "casos", "folio", { asunto: asunto.trim(), descripcion: descripcion.trim() }, "Caso registrado");
  }}>
    <label>Asunto<input name="asunto" required maxLength={120} placeholder="Ej. Mi cita de reinscripción no aparece"
      value={asunto} onChange={(e) => setAsunto(e.target.value)} onBlur={() => setTocados((previo) => ({ ...previo, asunto: true }))}
      aria-invalid={errorAsunto} aria-describedby={errorAsunto ? "e4-asunto-error" : undefined} />
      {errorAsunto && <small className={s.campoError} id="e4-asunto-error">Escribe un asunto para identificar el caso.</small>}
    </label>
    <label>Descripción<textarea name="descripcion" rows={5} required maxLength={2000} placeholder="Explica qué ocurrió y desde cuándo."
      value={descripcion} onChange={(e) => setDescripcion(e.target.value)} onBlur={() => setTocados((previo) => ({ ...previo, descripcion: true }))}
      aria-invalid={errorDescripcion} aria-describedby="e4-descripcion-ayuda" />
      <small className={errorDescripcion ? s.campoError : s.ayuda} id="e4-descripcion-ayuda">
        {errorDescripcion ? "Agrega una descripción del caso." : `${descripcion.length} / 2000 caracteres`}
      </small>
    </label>
    <button className={s.primario} disabled={ocupado}>{ocupado ? "Registrando…" : "Registrar caso"}</button>
  </form>;
}

export default function Solicitudes({ demo = false }) {
  const [panel, setPanel] = useState(null);
  const [vista, setVista] = useState("inicio");
  const [filtro, setFiltro] = useState("");
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [revision, setRevision] = useState(0);
  const [ordenVista, setOrdenVista] = useState(null);
  const [casoVista, setCasoVista] = useState(null);
  const titulo = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    solicitudes("", "GET", undefined, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setPanel(data); })
      .catch((e) => { if (!controller.signal.aborted) setError(e.message); })
      .finally(() => { if (!controller.signal.aborted) setCargando(false); });
    return () => controller.abort();
  }, [revision]);

  function ir(destino, tipo = "") {
    setVista(destino); setFiltro(tipo); setCasoVista(null);
    requestAnimationFrame(() => titulo.current?.focus({ preventScroll: false }));
  }

  function recargar() {
    setCargando(true); setError(""); setRevision((valor) => valor + 1);
  }

  const pagos = panel?.pagos.filter((p) => !panel.facturas.some((f) => f.pago_id === p.id));
  function concepto(orden) {
    return orden.concepto ?? panel.adeudos.find((adeudo) => adeudo.id === orden.adeudo_id)?.concepto
      ?? `Adeudo institucional · ${orden.adeudo_id}`;
  }

  async function enviar(endpoint, lista, clave, datos, confirmacion) {
    setError(""); setMensaje(""); setOcupado(true);
    try {
      const creado = await solicitudes(endpoint, "POST", datos);
      setPanel((anterior) => ({
        ...anterior,
        [lista]: [creado, ...anterior[lista].filter((item) => item[clave] !== creado[clave])],
      }));
      setMensaje(`${confirmacion}. Folio ${creado.folio ?? creado.id}.`);
      if (lista === "ordenes") setOrdenVista(creado);
      if (lista === "casos") { ir("historial", "caso"); setCasoVista(creado.folio); }
      if (lista === "facturas") ir("historial", "factura");
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setOcupado(false);
    }
  }

  const actividad = panel ? [
    ...panel.ordenes.map((dato) => ({ tipo: "orden", dato, id: dato.id, titulo: concepto(dato), fecha: dato.creada_en, estado: dato.vigente ? "VIGENTE" : "VENCIDA" })),
    ...panel.facturas.map((dato) => ({ tipo: "factura", dato, id: dato.folio, titulo: "Solicitud de factura", fecha: dato.creada_en, estado: dato.estado })),
    ...panel.casos.map((dato) => ({ tipo: "caso", dato, id: dato.folio, titulo: dato.asunto, fecha: dato.creado_en, estado: dato.estado })),
  ].sort((a, b) => new Date(b.fecha) - new Date(a.fecha)) : [];
  const visibles = actividad.filter((item) => !filtro || filtro === item.tipo);
  const tramite = tramites.find((item) => item.id === vista);
  const encabezado = vista === "historial" ? "Historial de solicitudes" : tramite?.titulo;

  function historial(items) {
    return items.length ? <ul className={s.actividad}>
      {items.map(({ tipo, dato, id, titulo: nombre, fecha: momento, estado }) => <li key={id}>
        <div className={s.movimiento}>
          <span className={s.icono}><Icono nombre={tipo} size={20} /></span>
          <div><strong>{nombre}</strong><small>{fecha(momento)} · {id}</small></div>
          <Estado valor={estado} />
          {tipo === "orden" && <button className={s.secundario} onClick={() => setOrdenVista(dato)}>Ver orden</button>}
          {tipo === "caso" && <button className={s.secundario} aria-expanded={casoVista === id}
            onClick={() => setCasoVista(casoVista === id ? null : id)}>{casoVista === id ? "Ocultar detalle" : "Ver seguimiento"}</button>}
        </div>
        {tipo === "caso" && casoVista === id && <DetalleCaso caso={dato} />}
      </li>)}
    </ul> : <Vacio titulo="Sin trámites en esta vista" detalle="Las órdenes, facturas y casos que registres aparecerán en el historial." />;
  }

  return <Marco zona="Portal estudiantil">
    <nav className={s.navegacion} aria-label="Solicitudes del alumno">
      <button aria-current={vista !== "historial" ? "page" : undefined} onClick={() => ir("inicio")} disabled={ocupado}>Inicio</button>
      <button aria-current={vista === "historial" ? "page" : undefined} onClick={() => ir("historial")} disabled={ocupado}>Mi historial</button>
    </nav>
    {error && <p className={s.error} role="alert">{error}</p>}
    {mensaje && <p className={s.exito} role="status">{mensaje}</p>}
    {cargando && <p className={s.carga} role="status">Cargando solicitudes…</p>}
    {!cargando && !panel && <button className={s.secundario} onClick={recargar}>Volver a intentar</button>}
    {panel && (vista === "inicio" ? <>
      <section className={s.hero}>
        <div><p>Servicios escolares</p><h1 tabIndex={-1} ref={titulo}>Portal de solicitudes</h1><p>Realiza tus trámites de inscripción y consulta su progreso desde un solo lugar.</p></div>
        <dl className={s.perfil}>
          <div><dt>Estudiante</dt><dd>{panel.alumno.nombre}</dd></div>
          <div><dt>Número de control</dt><dd>{panel.alumno.matricula}</dd></div>
          <div><dt>Carrera</dt><dd>{panel.alumno.carrera}</dd></div>
          <div><dt>Periodo escolar</dt><dd>{panel.alumno.periodo}</dd></div>
          <div><dt>Correo institucional</dt><dd>{panel.alumno.correo}</dd></div>
          {panel.alumno.semestre && <div><dt>Semestre</dt><dd>{panel.alumno.semestre}{panel.alumno.estatus ? ` · ${panel.alumno.estatus.toLocaleLowerCase("es-MX").replaceAll("_", " ")}` : ""}</dd></div>}
        </dl>
      </section>
      <section className={s.seccion} aria-labelledby="e4-tramites">
        <h2 id="e4-tramites">Trámites disponibles</h2>
        <div className={s.tarjetas}>
          {tramites.map(({ id, titulo: nombre, texto, accion }) => <button key={id} className={s.tarjeta}
            onClick={() => ir(id)} data-tipo={id}>
            <span className={s.icono}><Icono nombre={id} /></span><strong>{nombre}</strong><span>{texto}</span>
            <span className={s.enlace}>{accion}<Icono nombre="flecha" size={17} /></span>
          </button>)}
        </div>
      </section>
      <section className={s.seccion} aria-labelledby="e4-actividad">
        <header className={s.fila}><h2 id="e4-actividad">Actividad reciente</h2><button className={s.secundario} onClick={() => ir("historial")}>Ver historial</button></header>
        {historial(actividad.slice(0, 3))}
      </section>
    </> : <section className={s.panel}>
      <button className={s.regresar} onClick={() => ir("inicio")} disabled={ocupado}><Icono nombre="volver" size={17} /> Volver a trámites</button>
      <header className={s.fila}><h1 tabIndex={-1} ref={titulo}>{encabezado}</h1>{vista === "historial" &&
        <button className={s.secundario} onClick={recargar} disabled={ocupado || cargando}>Actualizar historial</button>}</header>
      {tramite && <p className={s.bajada}>{tramite.texto}</p>}
      {vista === "orden" && <>
        <Orden alumno={panel.alumno} adeudos={panel.adeudos} emisionDisponible={panel.emisionDisponible !== false}
          ocupado={ocupado || cargando} generar={(adeudoId) => enviar("/ordenes", "ordenes", "id", { adeudoId }, "Orden generada")} />
        {panel.ordenes.length > 0 && <button className={s.secundario} onClick={() => ir("historial", "orden")}>Ver órdenes anteriores</button>}
      </>}
      {vista === "factura" && (panel.facturacionDisponible === false
        ? <Vacio icono="factura" titulo="Validación de pagos pendiente" detalle="Podrás solicitar la factura cuando el área de pagos habilite la consulta de pagos conciliados." />
        : <Factura pagos={pagos} ocupado={ocupado || cargando} enviar={enviar} verHistorial={() => ir("historial", "factura")} />)}
      {vista === "caso" && <FormularioCaso enviar={enviar} ocupado={ocupado || cargando} />}
      {vista === "historial" && <>
        <label className={s.filtro}>Tipo de trámite<select value={filtro} onChange={(e) => { setFiltro(e.target.value); setCasoVista(null); }}>
          <option value="">Todos los trámites</option>
          {tramites.map((item) => <option key={item.id} value={item.id}>{item.titulo}</option>)}
        </select></label>
        {historial(visibles)}
      </>}
    </section>)}
    {ordenVista && <Voucher orden={ordenVista} concepto={concepto(ordenVista)} demo={demo} cerrar={() => setOrdenVista(null)} />}
  </Marco>;
}
