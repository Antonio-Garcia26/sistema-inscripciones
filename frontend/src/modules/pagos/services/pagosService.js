import { apiFetch } from "../../../api/client";

/**
 * Cliente del módulo de Pagos. Todas las rutas cuelgan de /api/pagos (ver docs/api/pagos.md).
 * Convierte el error JSON del backend ({status, error, message}) en un Error legible.
 */
async function pagos(endpoint, { method = "GET", body } = {}) {
  try {
    return await apiFetch("/pagos" + endpoint, {
      method,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (error) {
    let detalle;
    try {
      detalle = JSON.parse(error.message);
    } catch {
      if (error instanceof TypeError) {
        throw new Error("No hay conexión con el servidor. Verifica que el backend esté encendido.", { cause: error });
      }
      throw error;
    }
    if ([401, 403].includes(detalle.status)) {
      throw new Error("Inicia sesión con una cuenta que tenga acceso al módulo de Pagos.", { cause: error });
    }
    throw new Error(detalle.message || detalle.detail || detalle.error || error.message, { cause: error });
  }
}

const nc = (numeroControl) => encodeURIComponent(numeroControl.trim());

export const pagosApi = {
  estadoCuenta: (numeroControl) => pagos(`/alumnos/${nc(numeroControl)}/estado-cuenta`),
  tieneAdeudos: (numeroControl) => pagos(`/alumnos/${nc(numeroControl)}/tiene-adeudos`),

  adeudos: ({ numeroControl, pagado } = {}) => {
    const params = new URLSearchParams();
    if (numeroControl) params.set("numeroControl", numeroControl.trim());
    if (pagado !== undefined && pagado !== "") params.set("pagado", pagado);
    const query = params.toString();
    return pagos("/adeudos" + (query ? `?${query}` : ""));
  },
  crearAdeudo: (datos) => pagos("/adeudos", { method: "POST", body: datos }),

  emitirReferencia: (numeroControl, idAdeudo) =>
    pagos("/referencias", { method: "POST", body: { numeroControl: numeroControl.trim(), idAdeudo } }),
  referencias: ({ estatus, numeroControl } = {}) => {
    const params = new URLSearchParams();
    if (estatus) params.set("estatus", estatus);
    if (numeroControl) params.set("numeroControl", numeroControl.trim());
    const query = params.toString();
    return pagos("/referencias" + (query ? `?${query}` : ""));
  },
  cancelarReferencia: (idReferencia, motivo) =>
    pagos(`/referencias/${idReferencia}/cancelar`, { method: "PATCH", body: { motivo } }),
  recibo: (idReferencia) => pagos(`/referencias/${idReferencia}/recibo`),

  conciliarCsv: (nombreArchivo, contenido, usuario) =>
    pagos("/conciliacion/csv", { method: "POST", body: { nombreArchivo, contenido, usuario } }),
  pagoManual: (datos) => pagos("/conciliacion/manual", { method: "POST", body: datos }),
  validarLinea: (datos) => pagos("/conciliacion/validar", { method: "POST", body: datos }),
  lotes: () => pagos("/conciliacion/lotes"),
  pendientesRevision: () => pagos("/conciliacion/revision"),
  sugerencias: (idMovimiento) => pagos(`/conciliacion/movimientos/${idMovimiento}/sugerencias`),
  corregirMovimiento: (idMovimiento, idReferencia, motivo, usuario) =>
    pagos(`/conciliacion/movimientos/${idMovimiento}/corregir`, { method: "POST", body: { idReferencia, motivo, usuario } }),
  descartarMovimiento: (idMovimiento, motivo, usuario) =>
    pagos(`/conciliacion/movimientos/${idMovimiento}/descartar`, { method: "POST", body: { motivo, usuario } }),
  lote: (idLote) => pagos(`/conciliacion/lotes/${idLote}`),

  resumen: () => pagos("/resumen"),
};
