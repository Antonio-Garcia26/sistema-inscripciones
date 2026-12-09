package com.nube.inscripciones.pagos.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Resultado de validar una línea de captura como lo hace el banco en ventanilla: con la sola cadena
 * se sabe si está bien capturada, a quién pertenece, hasta cuándo vale y si el importe corresponde.
 * Los campos Boolean son null cuando no se pudo evaluar (por ejemplo, sin monto).
 */
public record ValidacionLineaDTO(
    String lineaCaptura,
    boolean formatoValido,
    boolean digitosValidos,
    String numeroControl,
    Integer idAdeudo,
    Integer consecutivo,
    LocalDate fechaLimite,
    Boolean importeCorresponde,
    Boolean vigente,
    ReferenciaDTO referencia,
    boolean aceptable,
    List<String> observaciones
) {}
