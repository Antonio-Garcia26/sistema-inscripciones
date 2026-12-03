package com.nube.inscripciones.pagos.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record MovimientoDTO(
    Integer renglon,
    String lineaCaptura,
    BigDecimal monto,
    LocalDateTime fechaPago,
    String resultado,
    String detalle,
    Integer idReferencia,
    String numeroControl,
    String folioRecibo
) {}
