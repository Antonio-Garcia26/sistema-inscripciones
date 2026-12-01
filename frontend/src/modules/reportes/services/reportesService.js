// Cuando el backend esté listo, descomenta la siguiente línea y cambia USE_MOCK a false
// import { apiFetch } from "../../../api/client";

const USE_MOCK = true;

const MOCK_RESUMEN = {
  totalInscritos: 1240,
  pagosConciliados: 980,
  adeudosPendientes: 260,
  casosCriticos: 18,
};

const MOCK_POR_CARRERA = [
  { carrera: "Ing. en Sistemas", inscritos: 420, meta: 450 },
  { carrera: "Ing. Industrial", inscritos: 350, meta: 400 },
  { carrera: "Ing. en Gestión", inscritos: 280, meta: 350 },
  { carrera: "Ing. Mecatrónica", inscritos: 190, meta: 250 },
];

const MOCK_REGISTROS = [
  { id: 1, matricula: "21280101", alumno: "Ana López", carrera: "Ing. en Sistemas", tramite: "Reinscripción", estadoPago: "Conciliado", fecha: "2026-11-15" },
  { id: 2, matricula: "21280102", alumno: "Carlos Ruiz", carrera: "Ing. Industrial", tramite: "Inscripción", estadoPago: "Adeudo", fecha: "2026-11-16" },
  { id: 3, matricula: "21280103", alumno: "María Pérez", carrera: "Ing. en Sistemas", tramite: "Reinscripción", estadoPago: "Conciliado", fecha: "2026-11-18" },
  { id: 4, matricula: "21280104", alumno: "Luis Gómez", carrera: "Ing. en Gestión", tramite: "Caso Crítico", estadoPago: "Pendiente", fecha: "2026-11-20" },
  { id: 5, matricula: "21280105", alumno: "Sofía Torres", carrera: "Ing. Mecatrónica", tramite: "Reinscripción", estadoPago: "Conciliado", fecha: "2026-11-21" },
];

export async function obtenerDatosTablero() {
  if (USE_MOCK) {
    return {
      resumen: MOCK_RESUMEN,
      porCarrera: MOCK_POR_CARRERA,
      registros: MOCK_REGISTROS,
    };
  }
  // return await apiFetch("/reportes/tablero");
}