import { useEffect, useState } from "react";
import { pagosApi } from "../services/pagosService";
import { fecha, lineaCaptura, moneda } from "../services/formato";
import { Estatus, Mensaje } from "./Comunes";
import s from "../Pagos.module.css";

const EJEMPLO =
  "referencia,monto,fecha,folio\n" +
  "00222801010000004020726796,120.00,2026-12-07 10:15,BBVA-000123\n";
const MAX_BYTES = 2 * 1024 * 1024;
const MANUAL_VACIO = { lineaCaptura: "", monto: "", fechaPago: "", folioBancario: "" };

function leerArchivo(archivo) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve(lector.result);
    lector.onerror = () => reject(new Error("No se pudo leer el archivo."));
    lector.readAsText(archivo, "UTF-8");
  });
}

function descargarEjemplo() {
  const url = URL.createObjectURL(new Blob([EJEMPLO], { type: "text/csv" }));
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = "ejemplo_banco.csv";
  enlace.click();
  URL.revokeObjectURL(url);
}

/** Resultado de la validación "de ventanilla": lo que el banco sabe con solo leer la línea de captura. */
function Validacion({ v }) {
  if (!v) return null;
  const marca = (ok) => (ok === null || ok === undefined ? "—" : ok ? "✔" : "✘");
  return (
    <div className={`${s.validacion} ${v.aceptable ? s.ok : s.aviso}`}>
      <dl className={s.datosCompactos}>
        <dt>Dígitos verificadores</dt>
        <dd>{v.formatoValido ? marca(v.digitosValidos) : "✘ longitud"}</dd>
        <dt>Alumno / adeudo</dt>
        <dd>{v.numeroControl ? `${v.numeroControl} · adeudo ${v.idAdeudo}` : "—"}</dd>
        <dt>Fecha límite</dt>
        <dd>{v.fechaLimite ? `${fecha(v.fechaLimite, false)} ${marca(v.vigente)}` : "—"}</dd>
        <dt>Importe</dt>
        <dd>{marca(v.importeCorresponde)}</dd>
      </dl>
      <ul>
        {v.observaciones.map((o) => (
          <li key={o}>{o}</li>
        ))}
      </ul>
    </div>
  );
}

export default function ConciliacionPanel({ alCambiar }) {
  const [archivo, setArchivo] = useState(null);
  const [manual, setManual] = useState(MANUAL_VACIO);
  const [validacion, setValidacion] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [lotes, setLotes] = useState([]);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");
  const [procesando, setProcesando] = useState(false);

  useEffect(() => {
    let vigente = true;
    pagosApi
      .lotes()
      .then((datos) => vigente && setLotes(datos))
      .catch((e) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [version]);

  async function ejecutar(accion) {
    setProcesando(true);
    setError("");
    try {
      const lote = await accion();
      setResultado(lote);
      setVersion((v) => v + 1);
      alCambiar?.();
      return lote;
    } catch (e) {
      setError(e.message);
      return null;
    } finally {
      setProcesando(false);
    }
  }

  async function subirCsv(evento) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    if (!archivo) return;
    if (archivo.size > MAX_BYTES) {
      setError("El archivo supera 2 MB.");
      return;
    }
    const lote = await ejecutar(async () => pagosApi.conciliarCsv(archivo.name, await leerArchivo(archivo), "finanzas"));
    if (lote) {
      setArchivo(null);
      formulario.reset();
    }
  }

  function cambiarManual(campo, valor) {
    setManual({ ...manual, [campo]: valor });
    setValidacion(null);
  }

  async function validar() {
    setError("");
    try {
      setValidacion(
        await pagosApi.validarLinea({
          lineaCaptura: manual.lineaCaptura,
          monto: manual.monto || null,
          fechaPago: manual.fechaPago || null,
        }),
      );
    } catch (e) {
      setError(e.message);
    }
  }

  async function registrarManual(evento) {
    evento.preventDefault();
    const lote = await ejecutar(() =>
      pagosApi.pagoManual({
        lineaCaptura: manual.lineaCaptura,
        monto: manual.monto,
        fechaPago: manual.fechaPago || null,
        folioBancario: manual.folioBancario || null,
        usuario: "finanzas",
      }),
    );
    if (lote) {
      setManual(MANUAL_VACIO);
      setValidacion(null);
    }
  }

  async function verLote(idLote) {
    setError("");
    try {
      setResultado(await pagosApi.lote(idLote));
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <section className={s.panel}>
      <div className={s.columnas}>
        <form className={s.tarjeta} onSubmit={subirCsv}>
          <h3>Archivo del banco (CSV)</h3>
          <p className={s.tenue}>
            Columnas: <code>referencia,monto,fecha,folio</code> (fecha y folio opcionales). Acepta coma o punto y coma.{" "}
            <button type="button" className={s.enlace} onClick={descargarEjemplo}>Descargar ejemplo</button>
          </p>
          <input type="file" accept=".csv,text/csv,text/plain" onChange={(e) => setArchivo(e.target.files?.[0] ?? null)} />
          <div className={s.acciones}>
            <button type="submit" disabled={!archivo || procesando}>
              {procesando ? "Procesando…" : "Conciliar archivo"}
            </button>
          </div>
        </form>

        <form className={s.tarjeta} onSubmit={registrarManual}>
          <h3>Registrar un pago</h3>
          <label>
            Línea de captura
            <input
              value={manual.lineaCaptura}
              onChange={(e) => cambiarManual("lineaCaptura", e.target.value)}
              placeholder="26 dígitos"
              required
            />
          </label>
          <div className={s.dosCampos}>
            <label>
              Monto
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={manual.monto}
                onChange={(e) => cambiarManual("monto", e.target.value)}
                required
              />
            </label>
            <label>
              Fecha de pago
              <input
                type="datetime-local"
                value={manual.fechaPago}
                onChange={(e) => cambiarManual("fechaPago", e.target.value)}
              />
            </label>
          </div>
          <label>
            Folio del banco (opcional)
            <input
              value={manual.folioBancario}
              onChange={(e) => cambiarManual("folioBancario", e.target.value)}
              maxLength={40}
              placeholder="Número de operación o autorización"
            />
          </label>
          <Validacion v={validacion} />
          <div className={s.acciones}>
            <button type="button" className={s.secundario} onClick={validar} disabled={!manual.lineaCaptura.trim()}>
              Validar referencia
            </button>
            <button type="submit" disabled={procesando}>Registrar</button>
          </div>
        </form>
      </div>

      <Mensaje>{error}</Mensaje>

      {resultado && (
        <div className={s.tarjeta}>
          <div className={s.filaTitulo}>
            <h3>
              Lote #{resultado.idLote} · {resultado.origen === "CSV" ? resultado.nombreArchivo : "Captura manual"}
            </h3>
            <span>
              <strong>{resultado.conciliados}</strong> conciliados · <strong>{resultado.rechazados}</strong> a revisión · {resultado.total} total
            </span>
          </div>
          <div className={s.tablaScroll}>
            <table className={s.tabla}>
              <thead>
                <tr>
                  <th>Renglón</th>
                  <th>Línea de captura</th>
                  <th>Monto</th>
                  <th>Fecha</th>
                  <th>Folio banco</th>
                  <th>Resultado</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                {resultado.movimientos.map((m) => (
                  <tr key={m.idMovimiento ?? m.renglon}>
                    <td>{m.renglon}</td>
                    <td><code>{lineaCaptura(m.lineaCaptura)}</code></td>
                    <td>{moneda(m.monto)}</td>
                    <td>{fecha(m.fechaPago)}</td>
                    <td>{m.folioBancario ?? "—"}</td>
                    <td>
                      <Estatus valor={m.resultado} tipo="resultado" />
                      {m.revision && m.revision !== "PENDIENTE" && <> <Estatus valor={m.revision} tipo="revision" /></>}
                    </td>
                    <td>{m.numeroControl ? `${m.numeroControl} · ` : ""}{m.detalle}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {resultado.rechazados > 0 && (
            <p className={s.tenue}>Los movimientos no conciliados quedan en la pestaña <strong>Correcciones</strong> para revisarlos.</p>
          )}
        </div>
      )}

      {lotes.length > 0 && (
        <details className={s.historial}>
          <summary>Lotes procesados ({lotes.length})</summary>
          <div className={s.tablaScroll}>
            <table className={s.tabla}>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Origen</th>
                  <th>Fecha</th>
                  <th>Conciliados</th>
                  <th>A revisión</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {lotes.map((l) => (
                  <tr key={l.idLote}>
                    <td>{l.idLote}</td>
                    <td>{l.origen === "CSV" ? l.nombreArchivo : "Manual"}</td>
                    <td>{fecha(l.fechaCarga)}</td>
                    <td>{l.conciliados}</td>
                    <td>{l.rechazados}</td>
                    <td>
                      <button type="button" className={s.enlace} onClick={() => verLote(l.idLote)}>Ver detalle</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  );
}
