package com.nube.inscripciones.academico.dto;

import com.nube.inscripciones.academico.entity.CitaReinscripcion;
import java.time.LocalDateTime;

public record CitaReinscripcionDTO(
    Integer idCita,
    Integer idPeriodo,
    String clavePeriodo,
    String numeroControl,
    String nombreAlumno,
    LocalDateTime fechaHoraInicio,
    LocalDateTime fechaHoraFin,
    Integer creditosMinimos,
    Integer creditosMaximos,
    String estatus,
    Boolean reprogramada
) {
    public static CitaReinscripcionDTO fromEntity(CitaReinscripcion c) {
        String nombreCompleto = c.getAlumno().getNombre() + " "
            + c.getAlumno().getApellidoPaterno()
            + (c.getAlumno().getApellidoMaterno() != null ? " " + c.getAlumno().getApellidoMaterno() : "");
        return new CitaReinscripcionDTO(
            c.getIdCita(),
            c.getPeriodo().getIdPeriodo(),
            c.getPeriodo().getClavePeriodo(),
            c.getAlumno().getNumeroControl(),
            nombreCompleto,
            c.getFechaHoraInicio(),
            c.getFechaHoraFin(),
            c.getCreditosMinimos(),
            c.getCreditosMaximos(),
            c.getEstatus(),
            c.getReprogramada()
        );
    }
}