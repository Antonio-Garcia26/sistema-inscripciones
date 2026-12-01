export function crearApiFicticia() {
  const alumno = {
    nombre: "Lucía Hernández Reyes", matricula: "DEMO-001", carrera: "Ingeniería en Sistemas Computacionales",
    correo: "estudiante@example.invalid", periodo: "2026-2", semestre: 7, estatus: "VIGENTE",
  };
  const adeudo = { id: "ADEUDO-DEMO", concepto: "Reinscripción", montoCentavos: 125000, moneda: "MXN" };
  const pago = { id: "PAGO-DEMO", concepto: "Inscripción del periodo anterior", montoCentavos: 125000, moneda: "MXN" };
  const ordenes = [];
  const facturas = [];
  const casos = [];
  let consecutivo = 0;
  const folio = (tipo) => tipo + "-DEMO-" + String(++consecutivo).padStart(3, "0");
  const ahora = () => new Date().toISOString();
  const error = (status, detail) => Response.json({ status, detail }, { status });

  return async function demoFetch(ruta, opciones = {}) {
    const endpoint = String(ruta).replace(/^\/api\/solicitudes/, "");
    const metodo = opciones.method ?? "GET";
    const datos = opciones.body ? JSON.parse(opciones.body) : {};
    if (metodo === "GET" && endpoint === "") {
      return Response.json({ alumno, adeudos: [adeudo], pagos: [pago], ordenes, facturas, casos });
    }
    if (metodo === "GET" && endpoint === "/coordinacion/bandeja") {
      return Response.json({
        casos, ordenes,
        facturas: facturas.map((factura) => ({
          ...factura, alumno_nombre: alumno.nombre, alumno_matricula: alumno.matricula,
        })),
      });
    }
    if (metodo === "GET" && endpoint === "/coordinacion/casos") return Response.json(casos);
    if (metodo === "POST" && endpoint === "/ordenes") {
      if (datos.adeudoId !== adeudo.id) return error(404, "Adeudo ficticio no disponible");
      if (!ordenes.length) {
        ordenes.push({
          id: folio("ORD"), adeudo_id: adeudo.id, concepto: adeudo.concepto, referencia: "DEMO-SIN-VALOR-BANCARIO",
          monto_centavos: adeudo.montoCentavos, moneda: adeudo.moneda, vigente: true,
          vence_en: new Date(Date.now() + 7 * 86400000).toISOString(),
          alumno_nombre: alumno.nombre, alumno_matricula: alumno.matricula,
          alumno_carrera: alumno.carrera, alumno_correo: alumno.correo, periodo: alumno.periodo,
          creada_en: ahora(),
        });
      }
      return Response.json(ordenes[0]);
    }
    if (metodo === "POST" && endpoint === "/facturas") {
      if (datos.pagoId !== pago.id) return error(404, "Pago ficticio no disponible");
      if (facturas.length) return error(409, "Ya existe una solicitud para este pago");
      if (!/^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$/i.test(datos.rfc?.trim() ?? "")) {
        return error(400, "Formato inválido para RFC");
      }
      const factura = { folio: folio("FAC"), pago_id: pago.id, estado: "RECIBIDA", creada_en: ahora() };
      facturas.unshift(factura);
      return Response.json(factura);
    }
    if (metodo === "POST" && endpoint === "/casos") {
      const asunto = datos.asunto?.trim();
      const descripcion = datos.descripcion?.trim();
      if (!asunto || !descripcion) return error(400, "Completa el asunto y la descripción");
      const nuevo = {
        folio: folio("CASO"), alumno_nombre: alumno.nombre, alumno_matricula: alumno.matricula,
        asunto, descripcion, estado: "RECIBIDO", respuesta: null, version: 0,
        creado_en: ahora(), actualizado_en: ahora(),
      };
      casos.unshift(nuevo);
      return Response.json(nuevo);
    }
    if (metodo === "PATCH" && endpoint.endsWith("/horario")) {
      const id = endpoint.split("/").at(-2);
      const caso = casos.find((item) => item.folio === id);
      if (!caso || caso.version !== datos.version || caso.estado === "RESUELTO") {
        return error(409, "El caso cambió. Actualiza la bandeja.");
      }
      // En esta demo contemporánea, la hora del centro de México se expresa como UTC−06:00.
      const momento = new Date(datos.inicio + ":00-06:00");
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:(00|30)$/.test(datos.inicio) || !(momento > new Date())) {
        return error(400, "Selecciona un bloque futuro de 30 minutos.");
      }
      const cita = momento.toISOString();
      if (casos.some((item) => item !== caso && item.cita_inicio === cita)) {
        return error(409, "Ese horario ya está ocupado.");
      }
      Object.assign(caso, { cita_inicio: cita, estado: "EN_REVISION", version: caso.version + 1, actualizado_en: ahora() });
      return Response.json(caso);
    }
    if (metodo === "PATCH" && endpoint.startsWith("/coordinacion/casos/")) {
      const caso = casos.find((item) => item.folio === endpoint.split("/").at(-1));
      if (!caso) return error(404, "Caso ficticio no encontrado");
      const siguiente = { RECIBIDO: "EN_REVISION", EN_REVISION: "RESUELTO" }[caso.estado];
      if (caso.version !== datos.version || siguiente !== datos.estado) {
        return error(409, "El caso cambió. Actualiza la bandeja.");
      }
      const respuesta = datos.respuesta?.trim() ?? null;
      if (datos.estado === "RESUELTO" && !caso.cita_inicio) return error(409, "Asigna primero un horario");
      if (datos.estado === "RESUELTO" && !respuesta) return error(400, "Escribe una respuesta");
      Object.assign(caso, {
        estado: datos.estado, respuesta, version: caso.version + 1, actualizado_en: ahora(),
      });
      return Response.json(caso);
    }
    return error(404, "Ruta ficticia no disponible");
  };
}
