import logo from "./tecnm.jpg";
import { matrizQr } from "./qr";
import { code128 } from "./codigos";
import { fecha, moneda } from "../servicio";

const azul = "#1B396A";
const tinta = "#172B49";
const gris = "#49617E";
const borde = "#D9E3EF";
const fondo = "#F0F5FC";
const naranja = "#E87523";
const ancho = 612;
const alto = 792;
const encoder = new TextEncoder();
let logoPendiente;

export function cargarLogo() {
  logoPendiente ??= fetch(logo).then((respuesta) => {
    if (!respuesta.ok) throw new Error("No se pudo cargar el logotipo institucional.");
    return respuesta.arrayBuffer();
  }).then((bytes) => new Uint8Array(bytes)).catch((error) => {
    logoPendiente = undefined;
    throw error;
  });
  return logoPendiente;
}

export function prepararVoucher(orden, concepto, demo = false) {
  const referencia = orden.referencia;
  const barras = code128(referencia);
  const matriz = matrizQr(referencia);
  const items = [];
  const caja = (x, y, w, h, color) => items.push({ rect: true, x, y, w, h, color });
  const t = (x, y, value, size = 11, color = tinta, bold = false) =>
    items.push({ value: String(value ?? ""), x, y, size, color, bold });
  const label = (x, y, valor) => t(x, y, valor.toUpperCase(), 9, gris, true);
  const textoAjustado = (x, y, valor, espacio, size = 12) => {
    const lineas = envolver(valor, Math.floor(espacio / (size * 0.58)));
    lineas.slice(0, 2).forEach((linea, i) => t(x, y + i * 14, linea, size, tinta, true));
  };

  items.push({ imagen: true, x: 40, y: 22, w: 141, h: 60.35 });
  t(572 - 189, 45, "INSTITUTO TECNOLÓGICO DE TOLUCA", 9.3, azul, true);
  t(572 - 189, 63, "Sistema de inscripciones y reinscripciones", 9, gris);
  caja(40, 94, 532, 2, azul);
  caja(40, 94, 54, 2, naranja);
  t(40, 132, "Orden de pago", 30, azul, true);
  t(40, 154, "Documento para realizar un pago. No acredita que se haya efectuado.", 10, gris);
  if (demo) {
    caja(40, 170, 532, 28, "#FFF0E2");
    t(51, 188, "DEMOSTRACIÓN · DATOS FICTICIOS · NO VÁLIDO PARA PAGAR", 10, "#843604", true);
  } else if (orden.vigente === false) {
    caja(40, 170, 532, 28, "#FFF0E2");
    t(51, 188, "REFERENCIA VENCIDA · CONSULTA SI PUEDES GENERAR OTRA ORDEN", 10, "#843604", true);
  }

  caja(40, 214, 532, 151, fondo);
  label(55, 235, "Estudiante");
  textoAjustado(55, 254, orden.alumno_nombre, 495);
  label(55, 283, "Número de control");
  t(55, 301, orden.alumno_matricula, 12, tinta, true);
  label(225, 283, "Carrera");
  textoAjustado(225, 301, orden.alumno_carrera, 220, 11);
  label(470, 283, "Periodo escolar");
  t(470, 301, orden.periodo, 12, tinta, true);
  label(55, 339, "Concepto del pago");
  textoAjustado(206, 339, concepto, 350, 11);

  label(40, 390, "Importe");
  t(40, 417, moneda(orden.monto_centavos, orden.moneda) + " " + orden.moneda, 22, azul, true);
  label(255, 390, "Fecha de emisión");
  t(255, 412, fecha(orden.creada_en), 10, tinta, true);
  label(420, 390, "Fecha límite de pago");
  t(420, 412, fecha(orden.vence_en), 10, tinta, true);
  label(40, 447, "Folio de la orden");
  if (orden.alumno_correo) {
    label(326, 447, "Correo institucional");
    textoAjustado(326, 462, orden.alumno_correo, 240, 8);
  }
  t(40, 465, orden.id, 10, azul);
  caja(40, 480, 532, 1, borde);

  label(40, 504, "Referencia o línea de captura");
  const referenciaCorta = referencia.length <= 28;
  const renglones = referenciaCorta ? [referencia] : referencia.match(/.{1,40}/g);
  renglones.forEach((linea, index) => t(40, 527 + index * 17, linea, referenciaCorta ? 15 : 11, azul, true));

  const lado = 112;
  const moduloQr = lado / (matriz.length + 8);
  matriz.forEach((fila, y) => fila.forEach((punto, x) => {
    if (punto) caja(460 + (4 + x) * moduloQr, 490 + (4 + y) * moduloQr, moduloQr, moduloQr, "#101010");
  }));
  t(479, 617, "QR · referencia", 9, gris);

  const extension = barras.reduce((total, valor) => total + valor, 0);
  const modulo = Math.min(1.48, 380 / (extension + 20));
  let comienzo = 40 + (380 - extension * modulo) / 2;
  barras.forEach((valor, index) => {
    if (index % 2 === 0) caja(comienzo, 560, valor * modulo, 44, "#101010");
    comienzo += valor * modulo;
  });
  t(40, 622, "Code 128 · referencia", 9, gris);

  caja(40, 639, 532, 1, borde);
  t(40, 663, "Instrucciones de pago", 14, azul, true);
  const indicaciones = demo
    ? ["Ejemplo académico. No presentes esta referencia en un canal de pago.", "En el sistema institucional, verifica el importe y la vigencia antes de pagar."]
    : ["Verifica el importe, la referencia y la vigencia antes de pagar.", "Utiliza el canal habilitado por el Instituto y conserva el comprobante del pago."];
  indicaciones.forEach((linea, i) => t(40, 685 + 16 * i, linea, 10, gris));
  t(40, 725, "Horarios y fechas en hora del centro de México.", 9, gris);
  caja(40, 741, 532, 1, borde);
  t(40, 760, "Tecnológico Nacional de México · Instituto Tecnológico de Toluca", 9, azul, true);
  t(40, 775, "Información institucional: toluca.tecnm.mx", 8, gris);
  return items;
}

function envolver(value, limite) {
  const texto = String(value ?? "").trim();
  const resultado = [];
  let pendiente = texto;
  while (pendiente.length > limite) {
    const espacio = pendiente.lastIndexOf(" ", limite);
    const hasta = espacio > 0 ? espacio : limite;
    resultado.push(pendiente.slice(0, hasta));
    pendiente = pendiente.slice(hasta).trimStart();
  }
  if (pendiente) resultado.push(pendiente);
  return resultado;
}

const numero = (valor) => Number(valor.toFixed(3)).toString();
const rgb = (hex) => hex.slice(1).match(/../g).map((a) => numero(parseInt(a, 16) / 255)).join(" ");
const cp1252 = new Map([["€", 128], ["–", 150], ["—", 151], ["’", 146], ["·", 183]]);
const pdfTexto = (valor) => [...valor.normalize("NFC")].map((c) => {
  const codigo = cp1252.get(c) ?? c.codePointAt(0);
  return (codigo >= 32 && codigo <= 255 ? codigo : 63).toString(16).padStart(2, "0");
}).join("");

export function bytesPdf(items, jpg) {
  const contenido = items.map((item) => {
    const { x, y, w, h, size, bold, color, value } = item;
    if (item.imagen) return `q ${numero(w)} 0 0 ${numero(h)} ${numero(x)} ${numero(alto - y - h)} cm /Logo Do Q`;
    if (item.rect) return `${rgb(color)} rg ${[x, alto - y - h, w, h].map(numero).join(" ")} re f`;
    return `BT /${bold ? "B" : "R"} ${size} Tf ${rgb(color)} rg 1 0 0 1 ${x} ${alto - y} Tm <${pdfTexto(value)}> Tj ET`;
  }).join("\n");
  const stream = encoder.encode(contenido);
  const partes = [];
  const indices = [];
  let longitud = 0;
  const append = (value) => {
    const bytes = typeof value === "string" ? encoder.encode(value) : value;
    partes.push(bytes);
    longitud += bytes.length;
  };
  const objeto = (id, cabecera, binario) => {
    indices[id] = longitud;
    append(`${id} 0 obj\n${cabecera}\n`);
    if (binario) {
      append("stream\n");
      append(binario);
      append("\nendstream\n");
    }
    append("endobj\n");
  };
  append("%PDF-1.4\n");
  objeto(1, "<< /Type /Catalog /Pages 2 0 R >>");
  objeto(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  objeto(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ancho} ${alto}] /Resources << /Font << /R 4 0 R /B 5 0 R >> /XObject << /Logo 6 0 R >> >> /Contents 7 0 R >>`);
  objeto(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  objeto(5, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  objeto(6, `<< /Type /XObject /Subtype /Image /Width 1000 /Height 428 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg);
  objeto(7, `<< /Length ${stream.length} >>`, stream);
  const xref = longitud;
  append("xref\n0 8\n0000000000 65535 f \n");
  indices.slice(1).forEach((parte) => append(`${String(parte).padStart(10, "0")} 00000 n \n`));
  append(`trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const documento = new Uint8Array(longitud);
  let posicion = 0;
  for (const parte of partes) {
    documento.set(parte, posicion);
    posicion += parte.length;
  }
  return documento;
}
