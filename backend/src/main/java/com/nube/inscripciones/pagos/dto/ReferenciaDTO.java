package com.nube.inscripciones.pagos.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Referencia (línea de captura) de pago. Montos en pesos y en centavos (contrato del Equipo 4). */
public record ReferenciaDTO(
    Integer idReferencia,
    Integer idAdeudo,
    String numeroControl,
    String concepto,
    String lineaCaptura,
    BigDecimal monto,
    long montoCentavos,
    String moneda,
    String estatus,
    LocalDateTime fechaEmision,
    LocalDateTime fechaVencimiento,
    LocalDateTime fechaPago,
    LocalDateTime fechaConciliacion,
    String folioRecibo,
    String motivoCancelacion
) {}
