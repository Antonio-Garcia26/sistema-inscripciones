package com.nube.inscripciones.pagos.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Datos del recibo de un pago conciliado. El PDF/correo lo genera el Equipo 8 a partir de este JSON.
 */
public record ReciboDTO(
    String folio,
    LocalDateTime fechaExpedicion,
    AlumnoResumenDTO alumno,
    Integer idAdeudo,
    String concepto,
    String areaOrigen,
    BigDecimal monto,
    long montoCentavos,
    String moneda,
    String lineaCaptura,
    Integer idReferencia,
    LocalDateTime fechaPago
) {}
