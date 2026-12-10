package com.nube.inscripciones.pagos.dto;

/** Cierra un movimiento rechazado sin aplicarlo (duplicado real, devolución, etc.). */
public record DescartarMovimientoRequest(String motivo, String usuario) {}
