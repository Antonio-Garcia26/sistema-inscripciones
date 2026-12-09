import { useEffect, useState } from "react";
import { pagosApi } from "../services/pagosService";
import { fecha, lineaCaptura, moneda } from "../services/formato";
import { Estatus, Mensaje } from "./Comunes";
import s from "../Pagos.module.css";

/**
 * Bandeja de correcciones de captura: movimientos del banco que no se pudieron conciliar
 * solos. Finanzas rastrea a quién pertenece el pago (sugerencias por similitud de la línea
 * de captura, monto y alumno detectado) y lo aplica o lo descarta, siempre con un motivo.
 */
export default function CorreccionesPanel({ alCambiar }) {
  const [pendientes, setPendientes] = useState([]);
  const [version, setVersion] = useState(0);
  const [abierto, setAbierto] = useState(null);
  const [sugerencias, setSugerencias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    let vigente = true;
    pagosApi
      .pendientesRevision()
      .then((datos) => vigente && setPendientes(datos))
      .catch((e) => vigente && setError(e.message))
      .finally(() => vigente && setCargando(false));
    return () => {
      vigente = false;
    };
  }, [version]);

  async function verSugerencias(idMovimiento) {
    setError("");
    if (abierto === idMovimiento) {
      setAbierto(null);
      return;
    }
    try {
      setSugerencias(await pagosApi.sugerencias(idMovimiento));
      setAbierto(idMovimiento);
    } catch (e) {
      setError(e.message);
    }
  }

  async function resolver(accion, mensaje) {
    setError("");
    setAviso("");
    try {
      await accion();
      setAviso(mensaje);
      setAbierto(null);
      setVersion((v) => v + 1);
      alCambiar?.();
    } catch (e) {
      setError(e.message);
    }
  }

  function aplicar(m, sugerencia) {
    const ref = sugerencia.referencia;
    const motivo = window.prompt(
      `Aplicar el pago de ${moneda(m.monto)} a la referencia de ${ref.numeroControl} (${ref.concepto}).\nMotivo de la corrección:`,
    );
    if (!motivo?.trim()) return;
    resolver(
      () => pagosApi.corregirMovimiento(m.idMovimiento, ref.idReferencia, motivo.trim(), "finanzas"),
      `Pago aplicado a ${ref.numeroControl}. Se emitió su recibo.`,
    );
  }

  function descartar(m) {
    const motivo = window.prompt("Motivo para descartar el movimiento (ej. devuelto al cliente, no es de la institución):");
    if (!motivo?.trim()) return;
    resolver(() => pagosApi.descartarMovimiento(m.idMovimiento, motivo.trim(), "finanzas"), "Movimiento descartado.");
  }

  return (
    <section className={s.panel}>
      <div className={s.tarjeta}>
        <div className={s.filaTitulo}>
          <h3>Correcciones de captura</h3>
          <span>{pendientes.length} por revisar</span>
        </div>
        <p className={s.tenue}>
          Pagos que el banco reportó pero no coincidieron con una referencia vigente. Revisa las sugerencias de rastreo
          y aplica el pago al alumno correcto, o descártalo indicando el motivo.
        </p>
        <Mensaje>{error}</Mensaje>
        <Mensaje tipo="ok">{aviso}</Mensaje>

        {cargando ? (
          <p className={s.tenue}>Cargando…</p>
        ) : pendientes.length === 0 ? (
          <p className={s.tenue}>No hay movimientos pendientes de revisión.</p>
        ) : (
          <div className={s.tablaScroll}>
            <table className={s.tabla}>
              <thead>
                <tr>
                  <th>Lote</th>
                  <th>Línea de captura</th>
                  <th>Monto</th>
                  <th>Fecha</th>
                  <th>Folio banco</th>
                  <th>Resultado</th>
                  <th>Rastreo</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {pendientes.map((m) => (
                  <FilaMovimiento
                    key={m.idMovimiento}
                    m={m}
                    abierto={abierto === m.idMovimiento}
                    sugerencias={sugerencias}
                    alVer={() => verSugerencias(m.idMovimiento)}
                    alAplicar={(sug) => aplicar(m, sug)}
                    alDescartar={() => descartar(m)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

function FilaMovimiento({ m, abierto, sugerencias, alVer, alAplicar, alDescartar }) {
  const rastreo = m.numeroControlDetectado
    ? `Alumno ${m.numeroControlDetectado}${m.idAdeudoDetectado ? ` · adeudo ${m.idAdeudoDetectado}` : ""}`
    : "Sin datos legibles";
  return (
    <>
      <tr>
        <td>#{m.idLote}·{m.renglon}</td>
        <td><code>{m.lineaCaptura ? lineaCaptura(m.lineaCaptura) : "—"}</code></td>
        <td>{moneda(m.monto)}</td>
        <td>{fecha(m.fechaPago)}</td>
        <td>{m.folioBancario ?? "—"}</td>
        <td><Estatus valor={m.resultado} tipo="resultado" /></td>
        <td>
          {rastreo}
          <div className={s.tenue}>{m.detalle}</div>
        </td>
        <td>
          <div className={s.acciones}>
            <button type="button" className={s.enlace} onClick={alVer}>
              {abierto ? "Ocultar" : "Ver sugerencias"}
            </button>
            <button type="button" className={s.enlace} onClick={alDescartar}>Descartar</button>
          </div>
        </td>
      </tr>
      {abierto && (
        <tr>
          <td colSpan={8}>
            {sugerencias.length === 0 ? (
              <p className={s.tenue}>No se encontraron referencias candidatas. Verifica con el banco o descarta el movimiento.</p>
            ) : (
              <ul className={s.sugerencias}>
                {sugerencias.map((sug) => (
                  <li key={sug.referencia.idReferencia}>
                    <span>{sug.puntaje}</span>
                    <span>
                      <strong>{sug.referencia.numeroControl}</strong> · {sug.referencia.concepto} · {moneda(sug.referencia.monto)}
                    </span>
                    <code>{lineaCaptura(sug.referencia.lineaCaptura)}</code>
                    <Estatus valor={sug.referencia.estatus} />
                    <span className={s.tenue}>{sug.coincidencia}</span>
                    <button type="button" onClick={() => alAplicar(sug)}>Aplicar</button>
                  </li>
                ))}
              </ul>
            )}
          </td>
        </tr>
      )}
    </>
  );
}
