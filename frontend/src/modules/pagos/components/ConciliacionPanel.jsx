import { useEffect, useState } from "react";
import { pagosApi } from "../services/pagosService";
import { fecha, lineaCaptura, moneda } from "../services/formato";
import { Estatus, Mensaje } from "./Comunes";
import s from "../Pagos.module.css";

const EJEMPLO = "referencia,monto,fecha\n00222801020000001015,2850.00,2026-12-02 10:15\n";
const MAX_BYTES = 2 * 1024 * 1024;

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

export default function ConciliacionPanel({ alCambiar }) {
  const [archivo, setArchivo] = useState(null);
  const [manual, setManual] = useState({ lineaCaptura: "", monto: "", fechaPago: "" });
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
    if (!archivo) return;
    if (archivo.size > MAX_BYTES) {
      setError("El archivo supera 2 MB.");
      return;
    }
    const lote = await ejecutar(async () => pagosApi.conciliarCsv(archivo.name, await leerArchivo(archivo), "finanzas"));
    if (lote) {
      setArchivo(null);
      evento.target.reset();
    }
  }

  async function registrarManual(evento) {
    evento.preventDefault();
    const lote = await ejecutar(() =>
      pagosApi.pagoManual({
        lineaCaptura: manual.lineaCaptura,
        monto: manual.monto,
        fechaPago: manual.fechaPago || null,
        usuario: "finanzas",
      }),
    );
    if (lote) setManual({ lineaCaptura: "", monto: "", fechaPago: "" });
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
            Columnas: <code>referencia,monto,fecha</code>. Acepta coma o punto y coma.{" "}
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
              onChange={(e) => setManual({ ...manual, lineaCaptura: e.target.value })}
              placeholder="20 dígitos"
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
                onChange={(e) => setManual({ ...manual, monto: e.target.value })}
                required
              />
            </label>
            <label>
              Fecha de pago
              <input
                type="datetime-local"
                value={manual.fechaPago}
                onChange={(e) => setManual({ ...manual, fechaPago: e.target.value })}
              />
            </label>
          </div>
          <div className={s.acciones}>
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
              <strong>{resultado.conciliados}</strong> conciliados · <strong>{resultado.rechazados}</strong> con observaciones · {resultado.total} total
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
                  <th>Resultado</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                {resultado.movimientos.map((m) => (
                  <tr key={m.renglon}>
                    <td>{m.renglon}</td>
                    <td><code>{lineaCaptura(m.lineaCaptura)}</code></td>
                    <td>{moneda(m.monto)}</td>
                    <td>{fecha(m.fechaPago)}</td>
                    <td><Estatus valor={m.resultado} resultado /></td>
                    <td>{m.numeroControl ? `${m.numeroControl} · ` : ""}{m.detalle}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
                  <th>Observaciones</th>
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
