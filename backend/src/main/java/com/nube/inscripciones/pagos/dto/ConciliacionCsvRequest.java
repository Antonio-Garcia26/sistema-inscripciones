package com.nube.inscripciones.pagos.dto;

/**
 * Archivo del banco enviado como texto (el frontend lo lee con FileReader y lo manda en JSON,
 * así funciona con el cliente compartido {@code apiFetch}).
 */
public record ConciliacionCsvRequest(String nombreArchivo, String contenido, String usuario) {}
