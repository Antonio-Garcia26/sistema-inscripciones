import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { pagosApi } from "../services/pagosService";
import { ESTATUS_REFERENCIA, fecha, lineaCaptura, moneda } from "../services/formato";
import { Estatus, Mensaje } from "./Comunes";
import s from "../Pagos.module.css";

export default function ReferenciasPanel({ alCambiar }) {
  const [filtro, setFiltro] = useState({ estatus: "", numeroControl: "" });
  const [consulta, setConsulta] = useState({ estatus: "", numeroControl: "", version: 0 });
  const [referencias, setReferencias] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let vigente = true;
    pagosApi
      .referencias(consulta)
      .then((datos) => vigente && (setReferencias(datos), setError("")))
      .catch((e) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [consulta]);

  function buscar(evento) {
    evento.preventDefault();
    setConsulta({ ...filtro, version: consulta.version + 1 });
  }

  async function cancelar(ref) {
    const motivo = window.prompt(`Motivo para cancelar la referencia ${lineaCaptura(ref.lineaCaptura)}:`);
    if (!motivo?.trim()) return;
    try {
      await pagosApi.cancelarReferencia(ref.idReferencia, motivo.trim());
      setConsulta((c) => ({ ...c, version: c.version + 1 }));
      alCambiar?.();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <section className={s.panel}>
      <form className={s.barra} onSubmit={buscar}>
        <label htmlFor="ref-estatus">Estatus</label>
        <select id="ref-estatus" value={filtro.estatus} onChange={(e) => setFiltro({ ...filtro, estatus: e.target.value })}>
          <option value="">Todos</option>
          {Object.entries(ESTATUS_REFERENCIA).map(([valor, texto]) => (
            <option key={valor} value={valor}>{texto}</option>
          ))}
        </select>
        <label htmlFor="ref-nc">Número de control</label>
        <input id="ref-nc" value={filtro.numeroControl} onChange={(e) => setFiltro({ ...filtro, numeroControl: e.target.value })} maxLength={10} />
        <button type="submit">Buscar</button>
      </form>

      <Mensaje>{error}</Mensaje>
      {referencias?.length === 0 && <p className={s.tenue}>No hay referencias con esos filtros.</p>}

      {referencias?.length > 0 && (
        <div className={s.tablaScroll}>
          <table className={s.tabla}>
            <thead>
              <tr>
                <th>Línea de captura</th>
                <th>Alumno</th>
                <th>Concepto</th>
                <th>Monto</th>
                <th>Vence</th>
                <th>Estatus</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {referencias.map((r) => (
                <tr key={r.idReferencia}>
                  <td><code>{lineaCaptura(r.lineaCaptura)}</code></td>
                  <td>{r.numeroControl}</td>
                  <td>{r.concepto}</td>
                  <td>{moneda(r.monto)}</td>
                  <td>{fecha(r.fechaVencimiento)}</td>
                  <td>
                    <Estatus valor={r.estatus} />
                    {r.motivoCancelacion && <small className={s.tenue}> {r.motivoCancelacion}</small>}
                  </td>
                  <td>
                    {r.estatus === "PENDIENTE" && (
                      <button type="button" className={s.enlace} onClick={() => cancelar(r)}>Cancelar</button>
                    )}
                    {r.estatus === "CONCILIADO" && <Link to={`/pagos/recibo/${r.idReferencia}`}>{r.folioRecibo}</Link>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
