package com.nube.inscripciones.alumnos.dto;

import java.math.BigDecimal;

public record PerfilAlumnoDTO(
    String numeroControl,
    String nombre,
    String apellidoPaterno,
    String apellidoMaterno,
    String correoInstitucional,
    String nombreCarrera,
    String siglasCarrera,
    Integer semestreActual,
    BigDecimal promedioGeneral,
    BigDecimal promedioPeriodoAnterior,
    Integer creditosAcumulados,
    Integer materiasReprobadasPendientes,
    Boolean enCursoEspecial,
    String estatusAcademico
) {}
