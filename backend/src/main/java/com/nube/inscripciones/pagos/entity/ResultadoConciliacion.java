package com.nube.inscripciones.pagos.entity;

/** Resultado de cruzar un movimiento bancario contra las referencias emitidas. */
public enum ResultadoConciliacion {
    CONCILIADO,
    MONTO_DIFERENTE,
    SIN_REFERENCIA,
    DUPLICADO,
    REFERENCIA_VENCIDA,
    REFERENCIA_CANCELADA,
    FORMATO_INVALIDO
}
