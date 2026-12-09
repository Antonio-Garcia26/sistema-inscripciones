package com.nube.inscripciones.pagos.service;

import com.nube.inscripciones.academico.entity.Alumno;
import com.nube.inscripciones.pagos.dto.*;
import com.nube.inscripciones.pagos.entity.Adeudo;
import com.nube.inscripciones.pagos.entity.LoteConciliacion;
import com.nube.inscripciones.pagos.entity.MovimientoBancario;
import com.nube.inscripciones.pagos.entity.ReferenciaPago;

import java.math.BigDecimal;
import java.util.List;

/** Conversión de entidades a DTOs. Debe usarse dentro de una transacción (relaciones LAZY). */
final class PagosMapper {

    static final String MONEDA = "MXN";

    private PagosMapper() {
    }

    static long centavos(BigDecimal monto) {
        return monto == null ? 0 : monto.movePointRight(2).longValueExact();
    }

    static AlumnoResumenDTO alumno(Alumno a) {
        String nombre = String.join(" ", a.getNombre(), a.getApellidoPaterno(),
            a.getApellidoMaterno() == null ? "" : a.getApellidoMaterno()).trim();
        return new AlumnoResumenDTO(
            a.getNumeroControl(),
            nombre,
            a.getCarrera() == null ? null : a.getCarrera().getNombre(),
            a.getCorreoInstitucional(),
            a.getSemestreActual()
        );
    }

    static ReferenciaDTO referencia(ReferenciaPago r) {
        return new ReferenciaDTO(
            r.getIdReferencia(),
            r.getAdeudo().getIdAdeudo(),
            r.getNumeroControl(),
            r.getAdeudo().getConcepto(),
            r.getLineaCaptura(),
            r.getMonto(),
            centavos(r.getMonto()),
            MONEDA,
            r.getEstatus().name(),
            r.getFechaEmision(),
            r.getFechaVencimiento(),
            r.getFechaPago(),
            r.getFechaConciliacion(),
            r.getFolioRecibo(),
            r.getMotivoCancelacion()
        );
    }

    static AdeudoDTO adeudo(Adeudo a, ReferenciaPago vigente) {
        return new AdeudoDTO(
            a.getIdAdeudo(),
            a.getNumeroControl(),
            a.getAreaOrigen(),
            a.getConcepto(),
            a.getMonto(),
            centavos(a.getMonto()),
            MONEDA,
            Boolean.TRUE.equals(a.getPagado()),
            a.getFechaRegistro(),
            a.getFechaLiquidacion(),
            vigente == null ? null : referencia(vigente)
        );
    }

    static MovimientoDTO movimiento(MovimientoBancario m) {
        ReferenciaPago r = m.getReferencia();
        return new MovimientoDTO(
            m.getIdMovimiento(),
            m.getLote() == null ? null : m.getLote().getIdLote(),
            m.getRenglon(),
            m.getLineaCaptura(),
            m.getMonto(),
            m.getFechaPago(),
            m.getFolioBancario(),
            m.getResultado().name(),
            m.getDetalle(),
            r == null ? null : r.getIdReferencia(),
            r == null ? null : r.getNumeroControl(),
            r == null ? null : r.getFolioRecibo(),
            m.getNumeroControlDetectado(),
            m.getIdAdeudoDetectado(),
            m.getRevision() == null ? null : m.getRevision().name(),
            m.getMotivoRevision(),
            m.getRevisadoPor(),
            m.getFechaRevision()
        );
    }

    static LoteDTO lote(LoteConciliacion l, boolean conMovimientos) {
        List<MovimientoDTO> movimientos = conMovimientos
            ? l.getMovimientos().stream().map(PagosMapper::movimiento).toList()
            : List.of();
        return new LoteDTO(
            l.getIdLote(),
            l.getOrigen(),
            l.getNombreArchivo(),
            l.getUsuario(),
            l.getFechaCarga(),
            l.getTotal(),
            l.getConciliados(),
            l.getRechazados(),
            movimientos
        );
    }
}
