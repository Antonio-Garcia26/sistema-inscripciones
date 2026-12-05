import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { pagosApi } from "../services/pagosService";
import { fecha, moneda } from "../services/formato";
import { Mensaje } from "./Comunes";
import s from "../Pagos.module.css";

const VACIO = { numeroControl: "", concepto: "", monto: "", areaOrigen: "RECURSOS_FINANCIEROS" };

export default function AdeudosPanel({ alCambiar }) {
  const [filtro, setFiltro] = useState({ numeroControl: "", pagado: "false" });
  const [consulta, setConsulta] = useState({ numeroControl: "", pagado: "false", version: 0 });
  const [adeudos, setAdeudos] = useState(null);
  const [nuevo, setNuevo] = useState(VACIO);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    let vigente = true;
    pagosApi
      .adeudos(consulta)
      .then((datos) => vigente && setAdeudos(datos))
      .catch((e) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [consulta]);

  function buscar(evento) {
    evento.preventDefault();
    setError("");
    setConsulta({ ...filtro, version: consulta.version + 1 });
  }

  async function crear(evento) {
    evento.preventDefault();
    setError("");
    setAviso("");
    try {
      const adeudo = await pagosApi.crearAdeudo({ ...nuevo, monto: nuevo.monto });
      setAviso(`Adeudo #${adeudo.idAdeudo} registrado para ${adeudo.numeroControl}.`);
      setNuevo(VACIO);
      setConsulta((c) => ({ ...c, version: c.version + 1 }));
      alCambiar?.();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <section className={s.panel}>
      <form className={s.tarjeta} onSubmit={crear}>
        <h3>Registrar adeudo</h3>
        <div className={s.cuatroCampos}>
          <label>
            Número de control
            <input value={nuevo.numeroControl} onChange={(e) => setNuevo({ ...nuevo, numeroControl: e.target.value })} maxLength={10} required />
          </label>
          <label>
            Concepto
            <input value={nuevo.concepto} onChange={(e) => setNuevo({ ...nuevo, concepto: e.target.value })} maxLength={150} required />
          </label>
          <label>
            Monto
            <input type="number" min="0.01" step="0.01" value={nuevo.monto} onChange={(e) => setNuevo({ ...nuevo, monto: e.target.value })} required />
          </label>
          <label>
            Área
            <select value={nuevo.areaOrigen} onChange={(e) => setNuevo({ ...nuevo, areaOrigen: e.target.value })}>
              <option value="RECURSOS_FINANCIEROS">Recursos financieros</option>
              <option value="BIBLIOTECA">Biblioteca</option>
              <option value="SERVICIOS_ESCOLARES">Servicios escolares</option>
              <option value="LABORATORIOS">Laboratorios</option>
            </select>
          </label>
        </div>
        <div className={s.acciones}>
          <button type="submit">Registrar adeudo</button>
        </div>
      </form>

      <Mensaje>{error}</Mensaje>
      <Mensaje tipo="ok">{aviso}</Mensaje>

      <form className={s.barra} onSubmit={buscar}>
        <label htmlFor="ad-nc">Número de control</label>
        <input id="ad-nc" value={filtro.numeroControl} onChange={(e) => setFiltro({ ...filtro, numeroControl: e.target.value })} maxLength={10} />
        <label htmlFor="ad-pagado">Estado</label>
        <select id="ad-pagado" value={filtro.pagado} onChange={(e) => setFiltro({ ...filtro, pagado: e.target.value })}>
          <option value="false">Pendientes</option>
          <option value="true">Liquidados</option>
          <option value="">Todos</option>
        </select>
        <button type="submit">Buscar</button>
      </form>

      {adeudos?.length === 0 && <p className={s.tenue}>No hay adeudos con esos filtros.</p>}
      {adeudos?.length > 0 && (
        <div className={s.tablaScroll}>
          <table className={s.tabla}>
            <thead>
              <tr>
                <th>#</th>
                <th>Alumno</th>
                <th>Concepto</th>
                <th>Área</th>
                <th>Monto</th>
                <th>Registrado</th>
                <th>Liquidado</th>
              </tr>
            </thead>
            <tbody>
              {adeudos.map((a) => (
                <tr key={a.idAdeudo}>
                  <td>{a.idAdeudo}</td>
                  <td><Link to={`/pagos?nc=${a.numeroControl}`}>{a.numeroControl}</Link></td>
                  <td>{a.concepto}</td>
                  <td>{a.areaOrigen.replaceAll("_", " ")}</td>
                  <td>{moneda(a.monto)}</td>
                  <td>{fecha(a.fechaRegistro, false)}</td>
                  <td>{a.pagado ? fecha(a.fechaLiquidacion, false) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
