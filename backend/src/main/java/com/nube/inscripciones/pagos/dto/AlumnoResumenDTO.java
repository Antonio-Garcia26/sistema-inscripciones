package com.nube.inscripciones.pagos.dto;

/** Datos básicos del alumno que se muestran en estado de cuenta y recibo. */
public record AlumnoResumenDTO(
    String numeroControl,
    String nombreCompleto,
    String carrera,
    String correoInstitucional,
    Integer semestre
) {}
