package com.nube.inscripciones.solicitudes;

import java.time.ZoneId;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import com.nube.inscripciones.pagos.dto.AdeudoDTO;
import com.nube.inscripciones.pagos.dto.EmitirReferenciaRequest;
import com.nube.inscripciones.pagos.dto.ReferenciaDTO;
import com.nube.inscripciones.pagos.service.PagosService;

/**
 * Puente entre Solicitudes (Equipo 4) y los datos academicos/pagos reales.
 *
 * La version original de este adaptador solo leia {@code public.adeudos} y
 * dejaba la emision bancaria desconectada. En la integracion final usa el
 * servicio de Pagos (Equipo 5) para reutilizar exactamente el mismo flujo de
 * referencias, montos y conciliacion.
 */
@Component
final class DatosAcademicosSolicitudes implements IntegracionSolicitudes {

    private final JdbcTemplate db;
    private final PagosService pagos;

    DatosAcademicosSolicitudes(JdbcTemplate db, PagosService pagos) {
        this.db = db;
        this.pagos = pagos;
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
        return pagos.listarAdeudos(alumnoId, false).stream()
                .map(this::aAdeudo)
                .toList();
    }

    private Adeudo aAdeudo(AdeudoDTO a) {
        return new Adeudo(String.valueOf(a.idAdeudo()), a.concepto(), a.montoCentavos(), a.moneda());
    }

    @Override
    public List<Pago> pagosConciliados(String alumnoId) {
        return pagos.estadoCuenta(alumnoId).referencias().stream()
                .filter(r -> "CONCILIADO".equalsIgnoreCase(r.estatus()))
                .map(this::aPago)
                .toList();
    }

    private Pago aPago(ReferenciaDTO r) {
        return new Pago(String.valueOf(r.idReferencia()), r.concepto(), r.montoCentavos(), r.moneda());
    }

    @Override
    public boolean emisionDisponible() {
        return true;
    }

    @Override
    public boolean facturacionDisponible() {
        return true;
    }

    @Override
    public Referencia emitirReferencia(String alumnoId, String adeudoId) {
        Integer idAdeudo;
        try {
            idAdeudo = Integer.valueOf(adeudoId);
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException("El adeudo indicado no es valido", ex);
        }
        ReferenciaDTO ref = pagos.emitirReferencia(new EmitirReferenciaRequest(alumnoId, idAdeudo));
        return new Referencia(
                ref.lineaCaptura(),
                ref.montoCentavos(),
                ref.moneda(),
                ref.fechaVencimiento() == null
                        ? null
                        : ref.fechaVencimiento().atZone(ZoneId.systemDefault()).toOffsetDateTime());
    }
}
