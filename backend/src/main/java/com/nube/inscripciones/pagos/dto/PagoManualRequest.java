package com.nube.inscripciones.pagos.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Registro manual de un pago reportado por el banco (un solo movimiento). {@code folioBancario} es opcional. */
public record PagoManualRequest(
    String lineaCaptura,
    BigDecimal monto,
    LocalDateTime fechaPago,
    String folioBancario,
    String usuario
) {}
