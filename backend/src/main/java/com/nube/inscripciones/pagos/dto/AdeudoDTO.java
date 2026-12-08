package com.nube.inscripciones.pagos.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Adeudo de un alumno; {@code referenciaVigente} es la orden PENDIENTE que puede pagar, si existe. */
public record AdeudoDTO(
    Integer idAdeudo,
    String numeroControl,
    String areaOrigen,
    String concepto,
    BigDecimal monto,
    long montoCentavos,
    String moneda,
    boolean pagado,
    LocalDateTime fechaRegistro,
    LocalDateTime fechaLiquidacion,
    ReferenciaDTO referenciaVigente
) {}
