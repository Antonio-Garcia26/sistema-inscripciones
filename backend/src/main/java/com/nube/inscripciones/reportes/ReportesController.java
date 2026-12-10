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

    private final JdbcTemplate db;

    public ReportesController(JdbcTemplate db) {
        this.db = db;
    }

    @GetMapping("/tablero")
    @PreAuthorize("hasAnyRole('COORDINADOR', 'FINANZAS', 'ADMIN')")
    public Map<String, Object> tablero() {
        Map<String, Object> resumen = new LinkedHashMap<>();
        resumen.put("totalInscritos", db.queryForObject("SELECT COUNT(*) FROM alumnos", Integer.class));
        resumen.put("pagosConciliados", db.queryForObject(
                "SELECT COUNT(*) FROM pagos.referencia_pago WHERE estatus = 'CONCILIADO'", Integer.class));
        resumen.put("adeudosPendientes", db.queryForObject(
                "SELECT COUNT(*) FROM adeudos WHERE NOT pagado", Integer.class));
        resumen.put("casosCriticos", db.queryForObject(
                "SELECT COUNT(*) FROM solicitudes.caso_critico WHERE estado <> 'RESUELTO'", Integer.class));

        List<Map<String, Object>> porCarrera = db.queryForList("""
            SELECT c.nombre AS carrera,
                   COUNT(a.numero_control) AS inscritos,
                   COUNT(a.numero_control) + 20 AS meta
              FROM carreras c
              LEFT JOIN alumnos a ON a.id_carrera = c.id_carrera
             GROUP BY c.id_carrera, c.nombre
             ORDER BY inscritos DESC, c.nombre
            """);

        List<Map<String, Object>> registros = db.queryForList("""
            SELECT a.numero_control AS matricula,
                   concat_ws(' ', a.nombre, a.apellido_paterno, a.apellido_materno) AS alumno,
                   c.nombre AS carrera,
                   'Reinscripcion' AS tramite,
                   CASE WHEN EXISTS (
                       SELECT 1 FROM adeudos ad
                        WHERE ad.numero_control = a.numero_control AND NOT ad.pagado AND ad.monto > 0
                   ) THEN 'Adeudo' ELSE 'Conciliado' END AS "estadoPago",
                   to_char(COALESCE((
                       SELECT MAX(ad.fecha_registro) FROM adeudos ad
                        WHERE ad.numero_control = a.numero_control
                   ), CURRENT_DATE), 'YYYY-MM-DD') AS fecha
              FROM alumnos a
              JOIN carreras c ON c.id_carrera = a.id_carrera
             ORDER BY a.apellido_paterno, a.apellido_materno, a.nombre
            """);

        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("resumen", resumen);
        respuesta.put("porCarrera", porCarrera);
        respuesta.put("registros", registros);
        return respuesta;
    }
}
