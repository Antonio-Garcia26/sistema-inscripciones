import { useRef, useState } from "react";
import { moneda } from "./servicio";
import { Vacio } from "./Portal";
import s from "./Solicitudes.module.css";

const campos = [
  ["rfc", "RFC", "12 o 13 caracteres. Usa el registrado ante el SAT.", 13, /^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$/i],
  ["razonSocial", "Nombre o razón social", "Escríbelo como aparece en tu constancia de situación fiscal.", 200, /\S/],
  ["codigoPostal", "Código postal fiscal", "Cinco dígitos del domicilio fiscal.", 5, /^\d{5}$/],
  ["regimenFiscal", "Régimen fiscal", "Clave de tres dígitos de tu constancia.", 3, /^\d{3}$/],
  ["usoCfdi", "Uso de CFDI", "Clave de tres caracteres correspondiente al uso que le darás.", 3, /^[a-z0-9]{3}$/i],
  ["correo", "Correo de contacto", "Indica el correo para dar seguimiento a la solicitud.", 254, /^[^\s@]+@[^\s@]+\.[^\s@]+$/],
];

export default function Factura({ pagos, enviar, ocupado, verHistorial }) {
  const [datos, setDatos] = useState({});
  const [tocados, setTocados] = useState({});
  const [revision, setRevision] = useState(false);
  const [revisado, setRevisado] = useState(false);
  const tituloRevision = useRef(null);
  const pagoControl = useRef(null);
  const pago = pagos.find((p) => p.id === datos.pagoId);
  const invalido = campos.some(([id, , , , regla]) => !regla.test(datos[id]?.trim() ?? ""));
  function comprobar(evento) {
    evento.preventDefault();
    setRevisado(true);
    if (!invalido && pago) {
      setRevision(true);
      requestAnimationFrame(() => tituloRevision.current?.focus());
    }
  }

  if (!pagos.length) return <><Vacio icono="factura" titulo="Sin pagos disponibles para solicitar factura"
    detalle="Cuando un pago conciliado pueda facturarse, aparecerá aquí." /><button className={s.secundario} onClick={verHistorial}>Consultar historial</button></>;

  return <>
    <ol className={s.etapas} aria-label="Etapas de solicitud">
      <li aria-current={!revision ? "step" : undefined}>1. Datos fiscales</li><li aria-current={revision ? "step" : undefined}>2. Revisar y enviar</li>
    </ol>
    {revision ? <form onSubmit={async (evento) => {
      evento.preventDefault();
      const input = Object.fromEntries(Object.entries(datos).map(([clave, valor]) => [clave, valor.trim()]));
      if (await enviar("/facturas", "facturas", "folio", input, "Solicitud de factura registrada")) {
        setRevision(false); setDatos({}); setTocados({}); setRevisado(false);
      }
    }}>
      <h3 ref={tituloRevision} tabIndex={-1}>Confirma los datos de la solicitud</h3>
      <dl className={s.resumen}>
        <div><dt>Pago conciliado</dt><dd>{pago.concepto} · {moneda(pago.montoCentavos, pago.moneda)}</dd></div>
        {campos.map(([id, titulo]) => <div key={id}><dt>{titulo}</dt><dd>{datos[id]}</dd></div>)}
      </dl>
      <p className={s.ayuda}>Se registrará una solicitud de factura. Podrás consultar el folio y el estado en el historial.</p>
      <div className={s.acciones}><button type="button" className={s.secundario} disabled={ocupado} onClick={() => {
        setRevision(false);
        requestAnimationFrame(() => pagoControl.current?.focus());
      }}>Editar datos</button>
        <button className={s.primario} disabled={ocupado}>{ocupado ? "Enviando…" : "Enviar solicitud"}</button></div>
    </form> : <form noValidate onSubmit={comprobar}>
      <label>Pago conciliado<select ref={pagoControl} value={datos.pagoId ?? ""} onChange={(e) => setDatos({ ...datos, pagoId: e.target.value })}
        aria-invalid={revisado && !pago}>
        <option value="">Selecciona un pago</option>
        {pagos.map((p) => <option key={p.id} value={p.id}>{p.concepto} · {moneda(p.montoCentavos, p.moneda)}</option>)}
      </select></label>
      {revisado && !pago && <small className={s.campoError}>Selecciona un pago conciliado.</small>}
      <div className={s.campos}>
        {campos.map(([id, titulo, ayuda, max, regla]) => {
          const valor = datos[id] ?? "";
          const mostrar = Boolean((tocados[id] || revisado) && !regla.test(valor.trim()));
          return <label key={id}>{titulo}
            <input type={id === "correo" ? "email" : "text"} value={valor} maxLength={max}
              inputMode={["codigoPostal", "regimenFiscal"].includes(id) ? "numeric" : undefined}
              autoComplete="off" aria-invalid={mostrar} aria-describedby={`e4-${id}-ayuda`}
              onBlur={() => setTocados({ ...tocados, [id]: true })}
              onChange={(e) => setDatos({ ...datos, [id]: e.target.value })} />
            <small id={`e4-${id}-ayuda`} className={mostrar ? s.campoError : s.ayuda}>{mostrar ? "Revisa este campo. " : ""}{ayuda}</small>
          </label>;
        })}
      </div>
      <button className={s.primario}>Revisar solicitud</button>
    </form>}
  </>;
}
