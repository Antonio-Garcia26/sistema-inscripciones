package com.nube.inscripciones.pagos.dto;

import java.math.BigDecimal;

/** Totales para el tablero de Finanzas y para Reportes (Equipo 7). */
public record ResumenPagosDTO(
    long adeudosPendientes,
    BigDecimal montoAdeudosPendientes,
    long referenciasPendientes,
    long referenciasVencidas,
    long referenciasCanceladas,
    long pagosConciliados,
    BigDecimal montoConciliado
) {}
