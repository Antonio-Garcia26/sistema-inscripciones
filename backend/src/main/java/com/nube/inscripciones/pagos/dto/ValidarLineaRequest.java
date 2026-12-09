package com.nube.inscripciones.pagos.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Datos que se teclean en "ventanilla" para validar una línea de captura antes de registrar el pago. */
public record ValidarLineaRequest(String lineaCaptura, BigDecimal monto, LocalDateTime fechaPago) {}
