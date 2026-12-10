const ZONA = "America/Mexico_City";

export function moneda(valor) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(Number(valor ?? 0));
}

/** Las fechas del backend llegan como "2026-12-02T21:33:52" en hora del centro de México. */
export function fecha(valor, conHora = true) {
  if (!valor) return "—";
  const [d, t = "00:00"] = String(valor).split("T");
  const [anio, mes, dia] = d.split("-").map(Number);
  const [h, m] = t.split(":").map(Number);
  const local = new Date(anio, mes - 1, dia, h, m);
  return new Intl.DateTimeFormat("es-MX", conHora ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" })
    .format(local);
}

/** 00222801010000004020726796 -> 0022 2801 0100 0000 4020 7267 96 */
export function lineaCaptura(valor) {
  return (valor ?? "").replace(/(\d{4})(?=\d)/g, "$1 ");
}

export const ZONA_HORARIA = ZONA;

export const ESTATUS_REFERENCIA = {
  PENDIENTE: "Pendiente de pago",
  CONCILIADO: "Pagado",
  VENCIDO: "Vencida",
  CANCELADO: "Cancelada",
};

export const RESULTADO_CONCILIACION = {
  CONCILIADO: "Conciliado",
  MONTO_DIFERENTE: "Monto diferente",
  SIN_REFERENCIA: "Referencia no encontrada",
  DUPLICADO: "Duplicado",
  REFERENCIA_VENCIDA: "Pagada vencida",
  REFERENCIA_CANCELADA: "Referencia cancelada",
  FORMATO_INVALIDO: "Formato inválido",
};

export const ESTATUS_REVISION = {
  PENDIENTE: "Por revisar",
  CORREGIDO: "Corregido",
  DESCARTADO: "Descartado",
};
