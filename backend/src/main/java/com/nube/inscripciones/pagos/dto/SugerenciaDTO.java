package com.nube.inscripciones.pagos.dto;

/** Referencia candidata para corregir un movimiento mal capturado, con el porqué de la sugerencia. */
public record SugerenciaDTO(ReferenciaDTO referencia, int puntaje, String coincidencia) {}
