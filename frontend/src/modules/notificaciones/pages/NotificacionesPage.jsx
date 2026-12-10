import { useEffect, useMemo, useState } from "react";
import {
  notificacionesService,
  formatFecha,
} from "../services/notificacionesService";
import "../notificaciones.css";

function Alert({ text }) {
  if (!text) return null;
  return (
    <p className={text.includes("correctamente") ? "e8-success" : "e8-error"}>
      {text}
    </p>
  );
}

function Panel({ title, intro, children }) {
  return (
    <section className="e8-panel">
      <h2>{title}</h2>
      <div className="e8-panel-body">
        {intro && <p className="e8-notice">{intro}</p>}
        {children}
      </div>
    </section>
  );
}

function Table({ headers, rows, empty }) {
  return (
    <div className="e8-table-wrap">
      {rows.length ? (
        <table>
          <thead>
            <tr>
              {headers.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>{rows}</tbody>
        </table>
      ) : (
        <div className="e8-empty">{empty}</div>
      )}
    </div>
  );
}

function StudentView({ active }) {
  const [data, setData] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setError("");
    try {
      const res =
        active === "notificaciones"
          ? await notificacionesService.getMisNotificaciones()
          : active === "citas"
          ? await notificacionesService.getMisCitas()
          : await notificacionesService.getMisComprobantes();
      setData(res);
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
  }, [active]);

  async function handleAction(fn) {
    setBusy(true);
    setError("");
    try {
      const r = await fn();
      await load();
      if (r?.estado) {
        setError(
          r.estado === "ENVIADO"
            ? "Correo enviado correctamente."
            : `Correo no enviado: ${r.detalle || r.estado}`
        );
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDownload(id, folio) {
    try {
      await notificacionesService.descargarPdf(
        `/notificaciones/estudiante/comprobantes/${id}/pdf`,
        `${folio}.pdf`
      );
    } catch (e) {
      setError(e.message);
    }
  }

  if (active === "notificaciones") {
    return (
      <Panel
        title="Mis notificaciones"
        intro="Avisos de citas y cambios recibidos desde el sistema académico."
      >
        <Alert text={error} />
        <div className="e8-notice-list">
          {data.map((n) => (
            <article key={n.id} className={n.leida ? "read" : ""}>
              <div>
                <span className="e8-tag">{n.tipo}</span>
                <h3>{n.asunto}</h3>
                <p>{n.mensaje}</p>
                <small>{formatFecha(n.creado)}</small>
              </div>
              {!n.leida && (
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() =>
                    handleAction(() => notificacionesService.marcarLeida(n.id))
                  }
                >
                  Marcar leída
                </button>
              )}
            </article>
          ))}
        </div>
        {!data.length && (
          <div className="e8-empty">
            No tienes notificaciones pendientes o recibidas.
          </div>
        )}
      </Panel>
    );
  }

  if (active === "citas") {
    return (
      <Panel
        title="Mi cita de reinscripción"
        intro="Las citas se muestran cuando el equipo académico comparte la información."
      >
        <Alert text={error} />
        <Table
          headers={["Actividad", "Fecha y hora", "Lugar", "Estado"]}
          rows={data.map((c) => (
            <tr key={c.id}>
              <td>{c.descripcion}</td>
              <td>{formatFecha(c.fecha_hora)}</td>
              <td>{c.lugar}</td>
              <td>
                <span className="e8-tag">{c.estado}</span>
              </td>
            </tr>
          ))}
          empty="Todavía no se han recibido citas para tu número de control."
        />
      </Panel>
    );
  }

  return (
    <Panel
      title="Mis comprobantes"
      intro="Documentos generados a partir de pagos confirmados y horarios recibidos."
    >
      <Alert text={error} />
      <Table
        headers={["Folio", "Tipo", "Emisión", "Acciones"]}
        rows={data.map((c) => (
          <tr key={c.id}>
            <td>{c.folio}</td>
            <td>{c.tipo === "PAGO" ? "Recibo de pago" : "Horario"}</td>
            <td>{formatFecha(c.emitido)}</td>
            <td className="e8-actions">
              <button
                className="secondary"
                onClick={() => handleDownload(c.id, c.folio)}
              >
                Descargar PDF
              </button>
              {c.tipo === "PAGO" && (
                <button
                  disabled={busy}
                  onClick={() =>
                    handleAction(() =>
                      notificacionesService.enviarComprobanteEstudiante(c.id)
                    )
                  }
                >
                  Enviar a mi correo
                </button>
              )}
            </td>
          </tr>
        ))}
        empty="No existen comprobantes disponibles."
      />
    </Panel>
  );
}

function AdminView({ active }) {
  const [data, setData] = useState([]);
  const [summary, setSummary] = useState({});
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setError("");
    try {
      if (active === "resumen") {
        setSummary(await notificacionesService.getResumenAdmin());
        return;
      }
      const loaders = {
        estudiantes: notificacionesService.getEstudiantesAdmin,
        citas: notificacionesService.getCitasAdmin,
        notificaciones: notificacionesService.getNotificacionesAdmin,
        comprobantes: notificacionesService.getComprobantesAdmin,
        correos: notificacionesService.getCorreosAdmin,
      };
      setData(await loaders[active]());
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
  }, [active]);

  async function handleSend(id) {
    setBusy(true);
    setError("");
    try {
      const r = await notificacionesService.enviarComprobanteAdmin(id);
      await load();
      setError(
        r.estado === "ENVIADO"
          ? "Correo enviado correctamente."
          : `El correo no se envió (${r.estado}): ${r.detalle || ""}`
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDownload(id, folio) {
    try {
      await notificacionesService.descargarPdf(
        `/notificaciones/admin/comprobantes/${id}/pdf`,
        `${folio}.pdf`
      );
    } catch (e) {
      setError(e.message);
    }
  }

  const rows = useMemo(
    () =>
      data.filter((x) =>
        JSON.stringify(x).toLowerCase().includes(filter.toLowerCase())
      ),
    [data, filter]
  );

  if (active === "resumen") {
    return (
      <Panel
        title="Administración de notificaciones y comprobantes"
        intro="Panel de control de notificaciones, comprobantes y envíos institucionales."
      >
        <Alert text={error} />
        <div className="e8-stats">
          {[
            ["Estudiantes activos", summary.estudiantes],
            ["Citas recibidas", summary.citas],
            ["Notificaciones", summary.notificaciones],
            ["Comprobantes", summary.comprobantes],
            ["Correos enviados", summary.correosEnviados],
          ].map(([label, val]) => (
            <div key={label}>
              <span>{label}</span>
              <strong>{val ?? "—"}</strong>
            </div>
          ))}
        </div>
        <div className="e8-notice">
          Estado SMTP:{" "}
          <strong>
            {summary.smtpConfigurado
              ? "Configurado"
              : "Pendiente de configuración"}
          </strong>
          . Los correos no se marcan como enviados si el servidor no confirma
          el envío.
        </div>
      </Panel>
    );
  }

  const titles = {
    estudiantes: "Estudiantes disponibles",
    citas: "Citas recibidas del equipo académico",
    notificaciones: "Notificaciones emitidas",
    comprobantes: "Comprobantes generados",
    correos: "Historial de envíos de correo",
  };

  return (
    <Panel title={titles[active]}>
      <Alert text={error} />
      {["estudiantes", "citas"].includes(active) && (
        <input
          className="e8-filter"
          placeholder="Buscar en los registros…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      )}
      {active === "estudiantes" && (
        <Table
          headers={[
            "Número de control",
            "Nombre",
            "Correo",
            "Carrera",
            "Semestre",
            "Estatus",
          ]}
          rows={rows.map((x) => (
            <tr key={x.numero_control}>
              <td>{x.numero_control}</td>
              <td>{x.nombre_completo}</td>
              <td>{x.correo_institucional}</td>
              <td>{x.carrera}</td>
              <td>{x.semestre}</td>
              <td>{x.estatus_academico}</td>
            </tr>
          ))}
          empty="No hay estudiantes cargados."
        />
      )}
      {active === "citas" && (
        <Table
          headers={[
            "Estudiante",
            "Control",
            "Actividad",
            "Fecha y hora",
            "Lugar",
            "Estado",
          ]}
          rows={rows.map((x) => (
            <tr key={x.id}>
              <td>{x.nombre_completo}</td>
              <td>{x.numero_control}</td>
              <td>{x.descripcion}</td>
              <td>{formatFecha(x.fecha_hora)}</td>
              <td>{x.lugar}</td>
              <td>{x.estado}</td>
            </tr>
          ))}
          empty="Aún no se han recibido citas."
        />
      )}
      {active === "notificaciones" && (
        <Table
          headers={[
            "Estudiante",
            "Tipo",
            "Asunto",
            "Mensaje",
            "Fecha",
            "Leída",
          ]}
          rows={rows.map((x) => (
            <tr key={x.id}>
              <td>{x.nombre_completo}</td>
              <td>{x.tipo}</td>
              <td>{x.asunto}</td>
              <td>{x.mensaje}</td>
              <td>{formatFecha(x.creado)}</td>
              <td>{x.leida ? "Sí" : "No"}</td>
            </tr>
          ))}
          empty="Todavía no hay notificaciones."
        />
      )}
      {active === "comprobantes" && (
        <Table
          headers={[
            "Folio",
            "Estudiante",
            "Tipo",
            "Referencia",
            "Emisión",
            "Acciones",
          ]}
          rows={rows.map((x) => (
            <tr key={x.id}>
              <td>{x.folio}</td>
              <td>{x.nombre_completo}</td>
              <td>{x.tipo}</td>
              <td>{x.referencia_origen}</td>
              <td>{formatFecha(x.emitido)}</td>
              <td className="e8-actions">
                <button
                  className="secondary"
                  onClick={() => handleDownload(x.id, x.folio)}
                >
                  PDF
                </button>
                {x.tipo === "PAGO" && (
                  <button disabled={busy} onClick={() => handleSend(x.id)}>
                    Enviar correo
                  </button>
                )}
              </td>
            </tr>
          ))}
          empty="No se han generado comprobantes."
        />
      )}
      {active === "correos" && (
        <Table
          headers={[
            "Fecha",
            "Estudiante",
            "Destinatario",
            "Asunto",
            "Estado",
            "Detalle",
            "Acción",
          ]}
          rows={rows.map((x) => (
            <tr key={x.id}>
              <td>{formatFecha(x.creado)}</td>
              <td>{x.numero_control}</td>
              <td>{x.destinatario}</td>
              <td>{x.asunto}</td>
              <td>
                <span className="e8-tag">{x.estado}</span>
              </td>
              <td>{x.detalle || "—"}</td>
              <td>
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const r =
                        await notificacionesService.reintentarCorreoAdmin(x.id);
                      await load();
                      setError(
                        r.estado === "ENVIADO"
                          ? "Reenvío enviado correctamente."
                          : `Reenvío no enviado: ${r.detalle || r.estado}`
                      );
                    } catch (e) {
                      setError(e.message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Reintentar
                </button>
              </td>
            </tr>
          ))}
          empty="Todavía no hay intentos de envío."
        />
      )}
    </Panel>
  );
}

export default function NotificacionesPage() {
  const [me, setMe] = useState(null);
  const [active, setActive] = useState("notificaciones");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    notificacionesService
      .getPerfil()
      .then((perfil) => {
        setMe(perfil);
        if (perfil?.rol === "ADMIN" || perfil?.rol === "COORDINADOR") {
          setActive("resumen");
        }
      })
      .catch(() => setMe(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="e8-module">Cargando módulo de notificaciones…</div>;
  }

  const isAdmin = me?.rol === "ADMIN" || me?.rol === "COORDINADOR";
  const tabs = isAdmin
    ? [
        ["resumen", "Resumen"],
        ["estudiantes", "Estudiantes"],
        ["citas", "Citas recibidas"],
        ["notificaciones", "Notificaciones"],
        ["comprobantes", "Comprobantes"],
        ["correos", "Historial de correos"],
      ]
    : [
        ["notificaciones", "Mis notificaciones"],
        ["citas", "Mi cita"],
        ["comprobantes", "Mis comprobantes"],
      ];

  return (
    <div className="e8-module">
      <div className="e8-topbar">
        <strong>
          {isAdmin ? "Administración · Notificaciones" : "Notificaciones y Comprobantes"}
        </strong>
        <span>{me?.nombre_completo || me?.username || "Sesión activa"}</span>
      </div>

      <nav className="e8-tabs">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            className={active === id ? "selected" : ""}
            onClick={() => setActive(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {isAdmin ? (
        <AdminView active={active} />
      ) : (
        <StudentView active={active} />
      )}
    </div>
  );
}