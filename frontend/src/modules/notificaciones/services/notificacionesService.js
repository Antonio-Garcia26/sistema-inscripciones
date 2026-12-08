import { apiFetch } from "../../../api/client";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";

export const notificacionesService = {
  getPerfil: () => apiFetch("/notificaciones/me"),

  // Estudiante
  getMisNotificaciones: () => apiFetch("/notificaciones/estudiante"),
  marcarLeida: (id) =>
    apiFetch(`/notificaciones/estudiante/${id}/leida`, { method: "PATCH" }),
  getMisCitas: () => apiFetch("/notificaciones/estudiante/citas"),
  getMisComprobantes: () => apiFetch("/notificaciones/estudiante/comprobantes"),
  enviarComprobanteEstudiante: (id) =>
    apiFetch(`/notificaciones/estudiante/comprobantes/${id}/correo`, {
      method: "POST",
    }),

  // Administrador
  getResumenAdmin: () => apiFetch("/notificaciones/admin/resumen"),
  getEstudiantesAdmin: () => apiFetch("/notificaciones/admin/estudiantes"),
  getCitasAdmin: () => apiFetch("/notificaciones/admin/citas"),
  getNotificacionesAdmin: () => apiFetch("/notificaciones/admin/lista"),
  getComprobantesAdmin: () => apiFetch("/notificaciones/admin/comprobantes"),
  getCorreosAdmin: () => apiFetch("/notificaciones/admin/correos"),
  enviarComprobanteAdmin: (id) =>
    apiFetch(`/notificaciones/admin/comprobantes/${id}/correo`, {
      method: "POST",
    }),
  reintentarCorreoAdmin: (id) =>
    apiFetch(`/notificaciones/admin/correos/${id}/reintentar`, {
      method: "POST",
    }),

  // Descarga binaria de PDF usando el token JWT global
  descargarPdf: async (rutaRelativa, nombreArchivo) => {
    const token = localStorage.getItem("token");
    const response = await fetch(`${API_URL}${rutaRelativa}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) {
      throw new Error(`No se pudo descargar el PDF (HTTP ${response.status})`);
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nombreArchivo;
    a.click();
    URL.revokeObjectURL(url);
  },
};

export function formatFecha(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}