package com.nube.inscripciones.pagos.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Renglón reportado por el banco, su resultado y, si aplica, su revisión manual por Finanzas. */
public record MovimientoDTO(
    Integer idMovimiento,
    Integer idLote,
    Integer renglon,
    String lineaCaptura,
    BigDecimal monto,
    LocalDateTime fechaPago,
    String folioBancario,
    String resultado,
    String detalle,
    Integer idReferencia,
    String numeroControl,
    String folioRecibo,
    String numeroControlDetectado,
    Integer idAdeudoDetectado,
    String revision,
    String motivoRevision,
    String revisadoPor,
    LocalDateTime fechaRevision
) {}
