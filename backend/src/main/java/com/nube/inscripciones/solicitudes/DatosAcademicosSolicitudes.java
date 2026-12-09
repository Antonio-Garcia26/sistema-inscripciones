package com.nube.inscripciones.solicitudes;

import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.server.ResponseStatusException;

import static org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE;

/** Lee las tablas de init.sql con la identidad autenticada. La emisión bancaria es externa. */
final class DatosAcademicosSolicitudes implements IntegracionSolicitudes {
    private final JdbcTemplate db;

    DatosAcademicosSolicitudes(JdbcTemplate db) {
        this.db = db;
    }

    @Override
    public Alumno alumno(String usuario) {
        var alumnos = db.query("""
            SELECT a.numero_control, concat_ws(' ', a.nombre, a.apellido_paterno, a.apellido_materno) AS nombre,
                   c.nombre AS carrera, a.correo_institucional, a.semestre_actual, a.estatus_academico,
                   coalesce(p.clave_periodo, 'Sin periodo activo') AS periodo
              FROM public.alumnos a
              JOIN public.carreras c ON c.id_carrera = a.id_carrera
              LEFT JOIN LATERAL (
                SELECT clave_periodo FROM public.periodos WHERE estatus = 'ACTIVO'
                ORDER BY fecha_inicio DESC, id_periodo DESC LIMIT 1
              ) p ON true
             WHERE a.numero_control = ? OR lower(a.correo_institucional) = lower(?)
             ORDER BY (a.numero_control = ?) DESC, a.numero_control LIMIT 2
            """, (fila, n) -> new Alumno(fila.getString("numero_control"), fila.getString("nombre"),
                fila.getString("numero_control"), fila.getString("carrera"), fila.getString("correo_institucional"),
                fila.getString("periodo"), fila.getInt("semestre_actual"), fila.getString("estatus_academico")),
            usuario, usuario, usuario);
        return alumnos.size() == 1 ? alumnos.getFirst() : null;
    }

    @Override
    public List<Adeudo> adeudos(String alumnoId) {
        return db.query("""
            SELECT id_adeudo::text AS id, concepto, (monto * 100)::bigint AS centavos
            FROM public.adeudos WHERE numero_control = ? AND NOT pagado AND monto > 0
            ORDER BY fecha_registro DESC, id_adeudo DESC
            """, (fila, n) -> new Adeudo(fila.getString("id"), fila.getString("concepto"),
                fila.getLong("centavos"), "MXN"), alumnoId);
    }

    @Override
    public List<Pago> pagosConciliados(String alumnoId) {
        // El esquema académico no contiene un registro de conciliación bancaria.
        return List.of();
    }

    @Override
    public boolean emisionDisponible() {
        return false;
    }

    @Override
    public boolean facturacionDisponible() {
        return false;
    }

    @Override
    public Referencia emitirReferencia(String alumnoId, String adeudoId) {
        throw new ResponseStatusException(SERVICE_UNAVAILABLE, "La emisión bancaria aún no está conectada");
    }
}
