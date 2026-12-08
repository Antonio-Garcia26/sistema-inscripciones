package com.nube.inscripciones.academico.dto;

import com.nube.inscripciones.academico.entity.Periodo;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record PeriodoDTO(
    Integer idPeriodo,
    String clavePeriodo,
    String nombre,
    LocalDate fechaInicio,
    LocalDate fechaFin,
    LocalDateTime inicioReinscripciones,
    LocalDateTime finReinscripciones,
    String estatus
) {
    public static PeriodoDTO fromEntity(Periodo p) {
        return new PeriodoDTO(
            p.getIdPeriodo(),
            p.getClavePeriodo(),
            p.getNombre(),
            p.getFechaInicio(),
            p.getFechaFin(),
            p.getInicioReinscripciones(),
            p.getFinReinscripciones(),
            p.getEstatus()
        );
    }
}