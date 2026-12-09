package com.nube.inscripciones.pagos.entity;

/** Estado de un movimiento bancario que no se pudo conciliar automáticamente. */
public enum EstatusRevision {
    /** Espera que Finanzas lo corrija o lo descarte. */
    PENDIENTE,
    /** Finanzas lo aplicó manualmente a la referencia correcta (con motivo). */
    CORREGIDO,
    /** Finanzas determinó que no procede (duplicado real, devolución, etc.). */
    DESCARTADO
}
