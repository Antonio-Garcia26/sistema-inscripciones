package com.nube.inscripciones.academico.dto;

import com.nube.inscripciones.academico.entity.HorarioGrupo;
import java.time.LocalTime;

public record HorarioDetalleDTO(
    Integer diaSemana,
    String diaNombre,
    LocalTime horaInicio,
    LocalTime horaFin,
    String turno,
    String edificio,
    String salon
) {
    public static HorarioDetalleDTO fromEntity(HorarioGrupo h) {
        String dia = switch (h.getDiaSemana()) {
            case 1 -> "Lunes";
            case 2 -> "Martes";
            case 3 -> "Miércoles";
            case 4 -> "Jueves";
            case 5 -> "Viernes";
            case 6 -> "Sábado";
            default -> "Día " + h.getDiaSemana();
        };
        return new HorarioDetalleDTO(
            h.getDiaSemana(),
            dia,
            h.getBloque().getHoraInicio(),
            h.getBloque().getHoraFin(),
            h.getBloque().getTurno(),
            h.getAula().getEdificio(),
            h.getAula().getSalon()
        );
    }
}