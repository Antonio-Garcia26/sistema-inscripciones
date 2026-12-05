package com.nube.inscripciones.pagos.entity;

/** Ciclo de vida de una referencia (orden) de pago. */
public enum EstatusReferencia {
    /** Emitida y vigente; el alumno puede pagarla. */
    PENDIENTE,
    /** El banco reportó el pago y coincidió con la referencia. Libera el adeudo. */
    CONCILIADO,
    /** Pasó su fecha de vencimiento sin pagarse. Se debe emitir una nueva. */
    VENCIDO,
    /** Cancelada manualmente por Finanzas. */
    CANCELADO
}
