package com.nube.inscripciones.alumnos.dto;

import com.nube.inscripciones.academico.dto.CitaReinscripcionDTO;
import java.time.LocalDateTime;

public record CitaAlumnoDTO(
    String clavePeriodo,
    LocalDateTime fechaHoraInicio,
    LocalDateTime fechaHoraFin,
    Integer creditosMinimos,
    Integer creditosMaximos,
    String estatus,
    Boolean reprogramada
) {
    public static CitaAlumnoDTO from(CitaReinscripcionDTO cita) {
        return new CitaAlumnoDTO(
            cita.clavePeriodo(),
            cita.fechaHoraInicio(),
            cita.fechaHoraFin(),
            cita.creditosMinimos(),
            cita.creditosMaximos(),
            cita.estatus(),
            cita.reprogramada()
        );
    }
}
