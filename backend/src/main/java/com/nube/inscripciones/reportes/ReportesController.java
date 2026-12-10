package com.nube.inscripciones.reportes;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Tablero de reportes (Equipo 7).
 *
 * La entrega original del equipo era una pantalla con datos simulados. En la
 * integracion final se alimenta del esquema compartido para que el tablero
 * muestre informacion real del sistema.
 */
@RestController
@RequestMapping("/api/reportes")
public class ReportesController {

    /**
     * Un renglon por alumno con cita en el periodo activo.
     * Fuente principal: reinscripcion.cita (donde el motor de reinscripcion guarda las citas y
     * marca finalizada_en al confirmar la carga). Respaldo: public.citas_reinscripcion e
     * public.inscripciones. Parametros: clave del periodo activo, id del periodo activo (x2).
     *
     * TODO: quitar "periodo LIKE 'DEMO%'" cuando reinscripcion use la clave real del periodo
     * (hoy el frontend y el seed usan los periodos de practica DEMO6/DEMO7/DEMO8).
     */
    private static final String CTE_ESTADO = """
        WITH citas AS (
            SELECT rc.alumno AS numero_control, rc.inicio, rc.finalizada_en
              FROM reinscripcion.cita rc
             WHERE rc.periodo = ? OR rc.periodo LIKE 'DEMO%'
            UNION ALL
            SELECT ci.numero_control, ci.fecha_hora_inicio::timestamptz, NULL::timestamptz
              FROM citas_reinscripcion ci
             WHERE ci.id_periodo = ?
        ), base AS (
            SELECT numero_control, MIN(inicio) AS inicio, MAX(finalizada_en) AS finalizada_en
              FROM citas
             GROUP BY numero_control
        ), estado AS (
            SELECT b.numero_control, b.inicio, b.finalizada_en,
                   i.fecha_confirmacion_carga, i.fecha_pago_conciliado,
                   (b.finalizada_en IS NOT NULL OR i.estatus_proceso IS NOT DISTINCT FROM 'INSCRITO') AS inscrito
              FROM base b
              LEFT JOIN inscripciones i
                     ON i.numero_control = b.numero_control AND i.id_periodo = ?
        )
        """;

    private final JdbcTemplate db;

    public ReportesController(JdbcTemplate db) {
        this.db = db;
    }

    @GetMapping("/tablero")
    @PreAuthorize("hasAnyRole('COORDINADOR', 'FINANZAS', 'ADMIN')")
    public Map<String, Object> tablero() {
        // Las cifras de inscripcion se limitan al periodo con estatus ACTIVO.
        Map<String, Object> periodo = db.queryForList(
                "SELECT id_periodo, clave_periodo FROM periodos WHERE estatus = 'ACTIVO' ORDER BY id_periodo DESC LIMIT 1")
                .stream().findFirst().orElse(null);
        Integer idPeriodo = periodo == null ? null : ((Number) periodo.get("id_periodo")).intValue();
        String clavePeriodo = periodo == null ? null : (String) periodo.get("clave_periodo");

        Map<String, Object> resumen = new LinkedHashMap<>();
        resumen.put("totalInscritos", idPeriodo == null ? 0 : db.queryForObject(
                CTE_ESTADO + "SELECT COUNT(*) FROM estado WHERE inscrito",
                Integer.class, clavePeriodo, idPeriodo, idPeriodo));
        resumen.put("pagosConciliados", db.queryForObject(
                "SELECT COUNT(*) FROM pagos.referencia_pago WHERE estatus = 'CONCILIADO'", Integer.class));
        resumen.put("adeudosPendientes", db.queryForObject(
                "SELECT COUNT(DISTINCT numero_control) FROM adeudos WHERE NOT pagado", Integer.class));
        resumen.put("casosCriticos", db.queryForObject(
                "SELECT COUNT(*) FROM solicitudes.caso_critico WHERE estado <> 'RESUELTO'", Integer.class));

        if (idPeriodo == null) {
            Map<String, Object> vacia = new LinkedHashMap<>();
            vacia.put("resumen", resumen);
            vacia.put("porCarrera", List.of());
            vacia.put("registros", List.of());
            return vacia;
        }

        // inscritos = alumnos con carga confirmada/inscritos; meta = alumnos con cita del periodo.
        List<Map<String, Object>> porCarrera = db.queryForList(CTE_ESTADO + """
            SELECT c.nombre AS carrera,
                   COUNT(e.numero_control) FILTER (WHERE e.inscrito) AS inscritos,
                   COUNT(e.numero_control) AS meta
              FROM carreras c
              LEFT JOIN alumnos a ON a.id_carrera = c.id_carrera
              LEFT JOIN estado e ON e.numero_control = a.numero_control
             WHERE c.activa
             GROUP BY c.id_carrera, c.nombre
             ORDER BY inscritos DESC, c.nombre
            """, clavePeriodo, idPeriodo, idPeriodo);

        // Un renglon por alumno con cita en el periodo activo (tenga o no carga confirmada).
        List<Map<String, Object>> registros = db.queryForList(CTE_ESTADO + """
            SELECT a.numero_control AS id,
                   a.numero_control AS matricula,
                   concat_ws(' ', a.nombre, a.apellido_paterno, a.apellido_materno) AS alumno,
                   c.nombre AS carrera,
                   CASE
                       WHEN EXISTS (
                           SELECT 1 FROM solicitudes.caso_critico cc
                            WHERE cc.alumno_id = a.numero_control AND cc.estado <> 'RESUELTO'
                       ) THEN 'Caso Crítico'
                       WHEN a.semestre_actual = 1 THEN 'Inscripción'
                       ELSE 'Reinscripción'
                   END AS tramite,
                   CASE
                       WHEN EXISTS (
                           SELECT 1 FROM adeudos ad
                            WHERE ad.numero_control = a.numero_control AND NOT ad.pagado
                       ) THEN 'Adeudo'
                       WHEN e.fecha_pago_conciliado IS NOT NULL OR EXISTS (
                           SELECT 1 FROM pagos.referencia_pago rp
                            WHERE rp.numero_control = a.numero_control AND rp.estatus = 'CONCILIADO'
                       ) THEN 'Conciliado'
                       ELSE 'Pendiente'
                   END AS "estadoPago",
                   to_char(COALESCE(e.fecha_pago_conciliado, e.finalizada_en,
                                    e.fecha_confirmacion_carga, e.inicio), 'YYYY-MM-DD') AS fecha
              FROM estado e
              JOIN alumnos a ON a.numero_control = e.numero_control
              JOIN carreras c ON c.id_carrera = a.id_carrera
             ORDER BY fecha DESC, matricula
            """, clavePeriodo, idPeriodo, idPeriodo);

        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("resumen", resumen);
        respuesta.put("porCarrera", porCarrera);
        respuesta.put("registros", registros);
        return respuesta;
    }
}
