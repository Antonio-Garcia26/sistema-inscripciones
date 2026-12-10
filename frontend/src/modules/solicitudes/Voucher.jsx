import { useEffect, useRef, useState } from "react";
import logo from "./documentos/tecnm.jpg";
import { bytesPdf, cargarLogo, prepararVoucher } from "./documentos/voucher";
import s from "./Solicitudes.module.css";

export default function Voucher({ orden, concepto, demo, cerrar }) {
  const [archivo, setArchivo] = useState(null);
  const [error, setError] = useState("");
  const modal = useRef(null);
  const dibujo = useRef(null);

  useEffect(() => {
    const dialogo = modal.current;
    dialogo.showModal();
    return () => dialogo.close();
  }, []);

  useEffect(() => {
    let cancelado = false;
    let url;
    async function generar() {
      try {
        const items = prepararVoucher(orden, concepto, demo);
        const bytes = bytesPdf(items, await cargarLogo());
        if (cancelado) return;
        url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
        setArchivo({ items, url });
      } catch (e) {
        if (!cancelado) setError(e.message);
      }
    }
    generar();
    return () => {
      cancelado = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [orden, concepto, demo]);

  function imprimir() {
    const ventana = window.open("", "_blank");
    if (!ventana) {
      setError("Safari bloqueó la ventana de impresión. Descarga el PDF e imprímelo desde el visor.");
      return;
    }
    ventana.opener = null;
    const doc = ventana.document;
    doc.title = "Orden de pago";
    const estilo = doc.createElement("style");
    estilo.textContent = "@page{margin:0;size:letter}body{margin:0;background:#fff}svg{display:block;width:100%;max-width:8.5in;height:auto;margin:auto}";
    doc.head.append(estilo);
    const pagina = doc.importNode(dibujo.current, true);
    const imagen = pagina.querySelector("image");
    imagen.setAttribute("href", new URL(logo, document.baseURI).href);
    doc.body.append(pagina);
    const recurso = new Image();
    recurso.src = imagen.getAttribute("href");
    recurso.decode().then(
      () => ventana.print(),
      () => { ventana.close(); setError("No se pudo preparar la impresión. Imprime desde el PDF descargado."); },
    );
  }

  return <dialog className={s.dialogo} ref={modal} onCancel={cerrar} aria-labelledby="e4-voucher">
    <div className={s.dialogoContenido}>
      <header className={s.fila}><h2 id="e4-voucher">Orden de pago</h2><button className={s.secundario} onClick={cerrar}>Cerrar</button></header>
      {!archivo && !error && <p role="status">Preparando el documento…</p>}
      {error && <p className={s.error} role="alert">{error}</p>}
      {archivo && <>
        <div className={s.acciones}>
          <a className={s.primario} href={archivo.url} download={`Orden-${String(orden.id).replace(/[^A-Za-z0-9-]/g, "")}.pdf`}>Descargar PDF</a>
          <button className={s.secundario} onClick={imprimir}>Imprimir</button>
        </div>
        <div className={s.hoja}>
          <svg ref={dibujo} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 612 792" role="img"
            aria-label="Vista previa de la orden con datos del estudiante, importe, vigencia y referencia">
            <rect width="612" height="792" fill="white" />
            {archivo.items.map((item, i) => {
              const { x, y, w, h, color, bold, size, value } = item;
              if (item.imagen) return <image key={i} href={logo} {...{ x, y, width: w, height: h }} />;
              if (item.rect) return <rect key={i} {...{ x, y, width: w, height: h, fill: color }} />;
              return <text key={i} x={x} y={y} fill={color} fontSize={size} fontWeight={bold ? 700 : 400} fontFamily="Helvetica,Arial,sans-serif" xmlSpace="preserve">{value}</text>;
            })}
          </svg>
        </div>
      </>}
    </div>
  </dialog>;
}
