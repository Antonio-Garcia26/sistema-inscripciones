package com.nube.inscripciones.pagos.dto;

import java.math.BigDecimal;

public record CrearAdeudoRequest(String numeroControl, String areaOrigen, String concepto, BigDecimal monto) {}
