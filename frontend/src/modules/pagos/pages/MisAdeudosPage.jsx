import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../../../auth/AuthContext";
import { pagosApi } from "../services/pagosService";
import { fecha, lineaCaptura, moneda } from "../services/formato";
import { Encabezado, Estatus, Mensaje } from "../components/Comunes";
import s from "../Pagos.module.css";

const CLAVE_NC = "numeroControl";

function leerNumeroControlGuardado() {
  try {
    return localStorage.getItem(CLAVE_NC) ?? "";
  } catch {
    return "";
  }
}

/**
 * Vista del alumno: adeudos, referencia de pago vigente y recibos.
 * Mientras el Equipo 1 integra el login, el número de control se captura aquí
 * (o llega como ?nc=22280102 desde otro módulo).
 */
export default function MisAdeudosPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const ncUrl = params.get("nc") ?? "";
  const ncSesion = user?.numeroControl ?? "";
  const [captura, setCaptura] = useState(ncUrl || ncSesion || leerNumeroControlGuardado());
  const [cuenta, setCuenta] = useState(null);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [cargando, setCargando] = useState(false);
  const [emitiendo, setEmitiendo] = useState(null);

  const cargar = useCallback(async (numeroControl) => {
    setCargando(true);
    setError("");
    try {
      setCuenta(await pagosApi.estadoCuenta(numeroControl));
    } catch (e) {
      setCuenta(null);
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (!ncUrl) return;
    let vigente = true;
    pagosApi
      .estadoCuenta(ncUrl)
      .then((datos) => vigente && (setCuenta(datos), setError("")))
      .catch((e) => vigente && (setCuenta(null), setError(e.message)));
    return () => {
      vigente = false;
    };
  }, [ncUrl]);

  useEffect(() => {
    if (ncUrl || !ncSesion) return;
    setCaptura(ncSesion);
    cargar(ncSesion);
  }, [ncUrl, ncSesion, cargar]);

  function consultar(evento) {
    evento.preventDefault();
    const nc = captura.trim();
    if (!nc) return;
    try {
      localStorage.setItem(CLAVE_NC, nc);
    } catch {
      // sin almacenamiento disponible: no pasa nada
    }
    setAviso("");
    if (nc === ncUrl) {
      cargar(nc);
    } else {
      setParams({ nc });
    }
  }

  async function generarReferencia(adeudo) {
    setEmitiendo(adeudo.idAdeudo);
    setError("");
    try {
      const ref = await pagosApi.emitirReferencia(cuenta.alumno.numeroControl, adeudo.idAdeudo);
      setAviso(`Referencia lista: ${lineaCaptura(ref.lineaCaptura)} (vigente hasta el ${fecha(ref.fechaVencimiento)})`);
      await cargar(cuenta.alumno.numeroControl);
    } catch (e) {
      setError(e.message);
    } finally {
      setEmitiendo(null);
    }
  }

  async function copiar(texto) {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso("Línea de captura copiada al portapapeles.");
    } catch {
      setAviso(`Línea de captura: ${texto}`);
    }
  }

  const conciliadas = cuenta?.referencias.filter((r) => r.estatus === "CONCILIADO") ?? [];

  return (
    <main className={s.pagina}>
      <Encabezado titulo="Mis adeudos y pagos" subtitulo="Consulta lo que debes, genera tu referencia bancaria y descarga tus recibos." />

      <form className={s.barra} onSubmit={consultar}>
        <label htmlFor="pagos-nc">Número de control</label>
        <input
          id="pagos-nc"
          value={captura}
          onChange={(e) => setCaptura(e.target.value)}
          placeholder="Ej. 22280102"
          maxLength={10}
          autoComplete="off"
        />
        <button type="submit" disabled={cargando || !captura.trim()}>
          {cargando ? "Consultando…" : "Consultar"}
        </button>
      </form>

      <Mensaje>{error}</Mensaje>
      <Mensaje tipo="ok">{aviso}</Mensaje>

      {cuenta && (
        <>
          <section className={s.tarjeta}>
            <div className={s.alumno}>
              <div>
                <strong>{cuenta.alumno.nombreCompleto}</strong>
                <span>
                  {cuenta.alumno.numeroControl} · {cuenta.alumno.carrera}
                  {cuenta.alumno.semestre ? ` · ${cuenta.alumno.semestre}° semestre` : ""}
                </span>
              </div>
              <div className={s.total}>
                <span>Total pendiente</span>
                <strong>{moneda(cuenta.totalPendiente)}</strong>
              </div>
            </div>
            {cuenta.adeudosPendientes.length === 0 ? (
              <Mensaje tipo="ok">No tienes adeudos pendientes. Tu reinscripción no está bloqueada por pagos.</Mensaje>
            ) : (
              <Mensaje tipo="aviso">
                Tienes {cuenta.adeudosPendientes.length} adeudo(s) pendiente(s). Mientras no se paguen, la reinscripción permanece bloqueada.
              </Mensaje>
            )}
          </section>

          {cuenta.adeudosPendientes.length > 0 && (
            <section>
              <h2>Adeudos pendientes</h2>
              <div className={s.lista}>
                {cuenta.adeudosPendientes.map((a) => (
                  <article key={a.idAdeudo} className={s.tarjeta}>
                    <div className={s.filaTitulo}>
                      <div>
                        <strong>{a.concepto}</strong>
                        <span className={s.tenue}>
                          {a.areaOrigen.replaceAll("_", " ")} · registrado {fecha(a.fechaRegistro, false)}
                        </span>
                      </div>
                      <strong className={s.monto}>{moneda(a.monto)}</strong>
                    </div>

                    {a.referenciaVigente ? (
                      <div className={s.referencia}>
                        <span>Línea de captura</span>
                        <code>{lineaCaptura(a.referenciaVigente.lineaCaptura)}</code>
                        <span className={s.tenue}>Vigente hasta {fecha(a.referenciaVigente.fechaVencimiento)}</span>
                        <div className={s.acciones}>
                          <button type="button" className={s.secundario} onClick={() => copiar(a.referenciaVigente.lineaCaptura)}>
                            Copiar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className={s.acciones}>
                        <button type="button" onClick={() => generarReferencia(a)} disabled={emitiendo === a.idAdeudo}>
                          {emitiendo === a.idAdeudo ? "Generando…" : "Generar referencia de pago"}
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
              <p className={s.tenue}>
                Paga en ventanilla o banca en línea con la línea de captura exacta y el monto indicado. El pago se refleja cuando Finanzas concilia el reporte del banco.
              </p>
            </section>
          )}

          {conciliadas.length > 0 && (
            <section>
              <h2>Pagos realizados</h2>
              <div className={s.tablaScroll}>
                <table className={s.tabla}>
                  <thead>
                    <tr>
                      <th>Folio</th>
                      <th>Concepto</th>
                      <th>Monto</th>
                      <th>Fecha de pago</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {conciliadas.map((r) => (
                      <tr key={r.idReferencia}>
                        <td>{r.folioRecibo}</td>
                        <td>{r.concepto}</td>
                        <td>{moneda(r.monto)}</td>
                        <td>{fecha(r.fechaPago)}</td>
                        <td>
                          <Link to={`/pagos/recibo/${r.idReferencia}`}>Ver recibo</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {cuenta.referencias.length > 0 && (
            <details className={s.historial}>
              <summary>Historial de referencias ({cuenta.referencias.length})</summary>
              <div className={s.tablaScroll}>
                <table className={s.tabla}>
                  <thead>
                    <tr>
                      <th>Línea de captura</th>
                      <th>Concepto</th>
                      <th>Monto</th>
                      <th>Emitida</th>
                      <th>Estatus</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cuenta.referencias.map((r) => (
                      <tr key={r.idReferencia}>
                        <td><code>{lineaCaptura(r.lineaCaptura)}</code></td>
                        <td>{r.concepto}</td>
                        <td>{moneda(r.monto)}</td>
                        <td>{fecha(r.fechaEmision)}</td>
                        <td><Estatus valor={r.estatus} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
        </>
      )}
    </main>
  );
}
