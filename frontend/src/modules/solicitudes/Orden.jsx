import { useState } from "react";
import { Vacio } from "./Portal";
import { moneda } from "./servicio";
import s from "./Solicitudes.module.css";

export default function Orden({ alumno, adeudos, emisionDisponible, ocupado, generar }) {
  const [seleccion, setSeleccion] = useState("");
  const adeudo = adeudos.find((item) => item.id === seleccion);

  if (!adeudos.length) {
    return <Vacio icono="orden" titulo="No hay adeudos disponibles"
      detalle="Puedes consultar las referencias que generaste antes en el historial." />;
  }

  return <form onSubmit={(e) => { e.preventDefault(); if (adeudo) generar(adeudo.id); }}>
    <fieldset className={s.adeudos}>
      <legend>Elige el adeudo que quieres pagar</legend>
      {adeudos.map((item) => <label key={item.id} className={s.adeudoOpcion}>
        <input name="adeudo" type="radio" value={item.id} checked={seleccion === item.id}
          onChange={(e) => setSeleccion(e.target.value)} required />
        <span><strong>{item.concepto}</strong><small>Adeudo {item.id}</small></span>
        <strong className={s.importe}>{moneda(item.montoCentavos, item.moneda)}</strong>
      </label>)}
    </fieldset>
    {adeudo && <div className={s.cita}>
      <strong>Datos para la orden</strong>
      <p>{alumno.nombre} · {alumno.matricula}</p>
      <p>{alumno.carrera} · {alumno.periodo}</p>
      {alumno.correo && <p>{alumno.correo}</p>}
      <small>La referencia y su vigencia se mostrarán al emitir la orden.</small>
    </div>}
    {!emisionDisponible && <p className={s.ayuda}>Consulta tus adeudos aquí. La emisión de referencias se habilitará cuando el área de pagos conecte su servicio.</p>}
    <button className={s.primario} disabled={!adeudo || !emisionDisponible || ocupado}>{ocupado ? "Generando…" : "Generar orden de pago"}</button>
  </form>;
}
