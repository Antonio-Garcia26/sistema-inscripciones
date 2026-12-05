import { useEffect, useState } from "react";
import { pagosApi } from "../services/pagosService";
import { moneda } from "../services/formato";
import { Mensaje } from "./Comunes";
import s from "../Pagos.module.css";

export default function ResumenPanel() {
  const [resumen, setResumen] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let vigente = true;
    pagosApi
      .resumen()
      .then((datos) => vigente && setResumen(datos))
      .catch((e) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, []);

  if (error) return <Mensaje>{error}</Mensaje>;
  if (!resumen) return <p className={s.tenue}>Cargando resumen…</p>;

  const tarjetas = [
    { titulo: "Adeudos pendientes", valor: resumen.adeudosPendientes, detalle: moneda(resumen.montoAdeudosPendientes) },
    { titulo: "Pagos conciliados", valor: resumen.pagosConciliados, detalle: moneda(resumen.montoConciliado) },
    { titulo: "Referencias por pagar", valor: resumen.referenciasPendientes, detalle: "vigentes" },
    { titulo: "Vencidas / canceladas", valor: resumen.referenciasVencidas + resumen.referenciasCanceladas, detalle: `${resumen.referenciasVencidas} vencidas` },
  ];

  return (
    <section className={s.kpis}>
      {tarjetas.map((t) => (
        <div key={t.titulo} className={s.kpi}>
          <span>{t.titulo}</span>
          <strong>{t.valor}</strong>
          <small>{t.detalle}</small>
        </div>
      ))}
    </section>
  );
}
