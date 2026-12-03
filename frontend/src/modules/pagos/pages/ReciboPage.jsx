import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { pagosApi } from "../services/pagosService";
import { fecha, lineaCaptura, moneda } from "../services/formato";
import { Mensaje } from "../components/Comunes";
import s from "../Pagos.module.css";

/** Recibo imprimible de un pago conciliado. El PDF/correo oficial lo genera el Equipo 8. */
export default function ReciboPage() {
  const { idReferencia } = useParams();
  const [recibo, setRecibo] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let vigente = true;
    pagosApi
      .recibo(idReferencia)
      .then((datos) => vigente && setRecibo(datos))
      .catch((e) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [idReferencia]);

  return (
    <main className={s.pagina}>
      <div className={`${s.acciones} ${s.noImprimir}`}>
        <Link to={recibo ? `/pagos?nc=${recibo.alumno.numeroControl}` : "/pagos"}>← Volver a mis adeudos</Link>
        {recibo && (
          <button type="button" onClick={() => window.print()}>
            Imprimir / guardar PDF
          </button>
        )}
      </div>

      <Mensaje>{error}</Mensaje>
      {!recibo && !error && <p className={s.tenue}>Cargando recibo…</p>}

      {recibo && (
        <article className={`${s.tarjeta} ${s.recibo}`}>
          <header className={s.reciboEncabezado}>
            <div>
              <span className={s.tenue}>Recibo de pago</span>
              <h1>{recibo.folio}</h1>
            </div>
            <div className={s.derecha}>
              <span className={s.tenue}>Expedido</span>
              <strong>{fecha(recibo.fechaExpedicion)}</strong>
            </div>
          </header>

          <dl className={s.datos}>
            <dt>Alumno</dt>
            <dd>{recibo.alumno.nombreCompleto}</dd>
            <dt>Número de control</dt>
            <dd>{recibo.alumno.numeroControl}</dd>
            <dt>Carrera</dt>
            <dd>{recibo.alumno.carrera}</dd>
            <dt>Concepto</dt>
            <dd>{recibo.concepto}</dd>
            <dt>Área</dt>
            <dd>{recibo.areaOrigen.replaceAll("_", " ")}</dd>
            <dt>Línea de captura</dt>
            <dd><code>{lineaCaptura(recibo.lineaCaptura)}</code></dd>
            <dt>Fecha de pago</dt>
            <dd>{fecha(recibo.fechaPago)}</dd>
          </dl>

          <div className={s.reciboTotal}>
            <span>Importe pagado</span>
            <strong>{moneda(recibo.monto)} {recibo.moneda}</strong>
          </div>
          <p className={s.tenue}>Pago conciliado con el reporte bancario. Este recibo libera el adeudo correspondiente.</p>
        </article>
      )}
    </main>
  );
}
