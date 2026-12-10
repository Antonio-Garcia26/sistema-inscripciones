package com.nube.inscripciones.alumnos.dto;

import java.time.LocalDate;

public record CardexItemDTO(
    Integer idCardex,
    String claveMateria,
    String nombreMateria,
    Integer creditos,
    String clavePeriodo,
    String nombrePeriodo,
    LocalDate fechaInicioPeriodo,
    LocalDate fechaFinPeriodo,
    Integer calificacion,
    String oportunidad,
    Boolean acreditada
) {}
