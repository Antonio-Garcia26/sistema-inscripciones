package com.nube.inscripciones.academico.dto;

import com.nube.inscripciones.academico.entity.Reticula;
import java.util.List;

public record ReticulaItemDTO(
    Integer idReticula,
    Integer idMateria,
    String claveMateria,
    String nombreMateria,
    Integer creditos,
    Integer semestreSugerido,
    Boolean esEspecialidad,
    List<String> clavesPrerrequisitos
) {
    public static ReticulaItemDTO fromEntity(Reticula r, List<String> prerrequisitos) {
        return new ReticulaItemDTO(
            r.getIdReticula(),
            r.getMateria().getIdMateria(),
            r.getMateria().getClaveMateria(),
            r.getMateria().getNombre(),
            r.getMateria().getCreditos(),
            r.getSemestreSugerido(),
            r.getEsEspecialidad(),
            prerrequisitos
        );
    }
}