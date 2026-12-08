package com.nube.inscripciones.pagos.dto;

import java.math.BigDecimal;

/** Respuesta rápida para otros módulos (reinscripción, portal): ¿el alumno está bloqueado por adeudos? */
public record TieneAdeudosDTO(
    String numeroControl,
    boolean tieneAdeudos,
    int cantidad,
    BigDecimal montoPendiente
) {}
