import { useEffect, useState } from "react";
import { obtenerDatosTablero } from "../services/reportesService";
import "../styles/reportes.css";

export default function ReportesPage() {
  const [resumen, setResumen] = useState(null);
  const [porCarrera, setPorCarrera] = useState([]);
  const [registros, setRegistros] = useState([]);

  const [filtroCarrera, setFiltroCarrera] = useState("Todas");
  const [filtroPago, setFiltroPago] = useState("Todos");
  const [busqueda, setBusqueda] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    obtenerDatosTablero().then((data) => {
      setResumen(data.resumen ?? null);
      if (!data.resumen) setError("La respuesta del servidor no contiene el resumen del tablero.");
      setPorCarrera(data.porCarrera ?? []);
      setRegistros(
        (data.registros ?? []).map((r) => ({
          ...r,
          estadoPago: r.estadoPago ?? r.estadopago ?? "Pendiente",
        })),
      );
    }).catch((err) => {
      setError(err?.message || "No se pudieron cargar los reportes.");
    });
  }, []);

  const termino = busqueda.trim().toLowerCase();
  const registrosFiltrados = registros.filter((r) => {
    const matchCarrera = filtroCarrera === "Todas" || r.carrera === filtroCarrera;
    const matchPago = filtroPago === "Todos" || r.estadoPago === filtroPago;
    const matchTexto =
      `${r.alumno ?? ""} ${r.matricula ?? ""}`.toLowerCase().includes(termino);
    return matchCarrera && matchPago && matchTexto;
  });

  // Encierra cada valor entre comillas y duplica las comillas internas (RFC 4180).
  const csv = (valor) => `"${String(valor ?? "").replace(/"/g, '""')}"`;

  const exportarCSV = () => {
    const headers = ["Matricula,Alumno,Carrera,Tramite,Estado de Pago,Fecha"];
    const rows = registrosFiltrados.map((r) =>
      [r.matricula, r.alumno, r.carrera, r.tramite, r.estadoPago, r.fecha].map(csv).join(",")
    );
    const csvContent = "\uFEFF" + [...headers, ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `reporte_inscripciones_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (error) return <div className="rep-container">Error al cargar reportes: {error}</div>;
  if (!resumen) return <div className="rep-container">Cargando reportes...</div>;

  return (
    <div className="rep-container">
      <header className="rep-header">
        <div>
          <h1>Tablero de Reportes</h1>
          <p>Seguimiento de inscripciones, reinscripciones y estado de pagos</p>
        </div>
        <button className="rep-btn-export" onClick={exportarCSV}>
          Exportar CSV ({registrosFiltrados.length})
        </button>
      </header>

      {/* Tarjetas KPI */}
      <section className="rep-kpis">
        <div className="rep-card">
          <span>Total Inscritos</span>
          <strong>{resumen.totalInscritos}</strong>
        </div>
        <div className="rep-card rep-ok">
          <span>Pagos Conciliados</span>
          <strong>{resumen.pagosConciliados}</strong>
        </div>
        <div className="rep-card rep-warn">
          <span>Adeudos Pendientes</span>
          <strong>{resumen.adeudosPendientes}</strong>
        </div>
        <div className="rep-card rep-danger">
          <span>Casos Críticos</span>
          <strong>{resumen.casosCriticos}</strong>
        </div>
      </section>

      {/* Gráfica de barras con CSS puro */}
      <section className="rep-panel">
        <h2>Avance por Carrera</h2>
        <div className="rep-bars">
          {porCarrera.map((item) => {
            const meta = Number(item.meta) || 0;
            const inscritos = Number(item.inscritos) || 0;
            const porcentaje = meta > 0 ? Math.round((inscritos / meta) * 100) : 0;
            const ancho = Math.min(porcentaje, 100);
            return (
              <div key={item.carrera} className="rep-bar-row">
                <div className="rep-bar-label">
                  <span>{item.carrera}</span>
                  <span>{inscritos} / {meta} ({porcentaje}%)</span>
                </div>
                <div className="rep-bar-track">
                  <div className="rep-bar-fill" style={{ width: `${ancho}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Filtros y Tabla */}
      <section className="rep-panel">
        <h2>Consulta Detallada</h2>
        <div className="rep-filters">
          <input
            type="text"
            placeholder="Buscar por matrícula o alumno..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          <select value={filtroCarrera} onChange={(e) => setFiltroCarrera(e.target.value)}>
            <option value="Todas">Todas las carreras</option>
            {porCarrera.map((c) => (
              <option key={c.carrera} value={c.carrera}>{c.carrera}</option>
            ))}
          </select>
          <select value={filtroPago} onChange={(e) => setFiltroPago(e.target.value)}>
            <option value="Todos">Todos los estados de pago</option>
            <option value="Conciliado">Conciliado</option>
            <option value="Pendiente">Pendiente</option>
            <option value="Adeudo">Adeudo</option>
          </select>
        </div>

        <div className="rep-table-wrap">
          <table className="rep-table">
            <thead>
              <tr>
                <th>Matrícula</th>
                <th>Alumno</th>
                <th>Carrera</th>
                <th>Trámite</th>
                <th>Estado de Pago</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {registrosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: "center" }}>No hay registros con esos filtros</td>
                </tr>
              ) : (
                registrosFiltrados.map((r) => (
                  <tr key={r.id}>
                    <td>{r.matricula}</td>
                    <td>{r.alumno}</td>
                    <td>{r.carrera}</td>
                    <td>{r.tramite}</td>
                    <td>
                      <span className={`rep-badge rep-badge-${r.estadoPago.toLowerCase()}`}>
                        {r.estadoPago}
                      </span>
                    </td>
                    <td>{r.fecha}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}