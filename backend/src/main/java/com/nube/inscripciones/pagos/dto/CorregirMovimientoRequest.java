package com.nube.inscripciones.pagos.dto;

/** Aplica un movimiento rechazado a la referencia correcta. El motivo es obligatorio (queda en bitácora). */
public record CorregirMovimientoRequest(Integer idReferencia, String motivo, String usuario) {}
