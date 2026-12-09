import { apiFetch } from "../../api/client";

export async function solicitudes(endpoint = "", method = "GET", data, signal) {
  try {
    return await apiFetch("/solicitudes" + endpoint, {
      method,
      signal,
      ...(data === undefined ? {} : { body: JSON.stringify(data) }),
    });
  } catch (error) {
    let detalle;
    try {
      detalle = JSON.parse(error.message);
    } catch {
      if (error.message === "Error HTTP 403" || error.message === "Error HTTP 401") {
        throw new Error("Inicia sesión con una cuenta que tenga acceso a este módulo.", { cause: error });
      }
      throw error;
    }
    if ([401, 403].includes(detalle.status)) {
      throw new Error("Inicia sesión con una cuenta que tenga acceso a este módulo.", { cause: error });
    }
    throw new Error(detalle.detail || detalle.message || detalle.error || error.message, { cause: error });
  }
}

export const estados = {
  RECIBIDA: "Recibida",
  EMITIDA: "Emitida",
  RECHAZADA: "Rechazada",
  RECIBIDO: "Recibido",
  EN_REVISION: "En revisión",
  RESUELTO: "Resuelto",
};

export function moneda(centavos, divisa) {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: divisa }).format(centavos / 100);
}

export function fecha(valor) {
  return new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Mexico_City",
  }).format(new Date(valor));
}

export function hora(valor) {
  return new Intl.DateTimeFormat("es-MX", { timeStyle: "short", timeZone: "America/Mexico_City" }).format(new Date(valor));
}

export function fechaLocal(valor) {
  const partes = Object.fromEntries(new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(valor)).map(({ type, value }) => [type, value]));
  return `${partes.year}-${partes.month}-${partes.day}T${partes.hour}:${partes.minute}`;
}
