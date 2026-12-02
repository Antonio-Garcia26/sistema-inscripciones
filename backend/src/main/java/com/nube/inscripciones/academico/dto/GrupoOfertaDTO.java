package com.nube.inscripciones.academico.dto;

import com.nube.inscripciones.academico.entity.Grupo;
import java.util.List;

public record GrupoOfertaDTO(
    Integer idGrupo,
    String claveGrupo,
    Integer idMateria,
    String claveMateria,
    String nombreMateria,
    Integer creditos,
    String docente,
    Integer cupoMaximo,
    Integer cupoOcupado,
    Integer cupoDisponible,
    String estatus,
    List<HorarioDetalleDTO> horarios
) {
    public static GrupoOfertaDTO fromEntity(Grupo g, List<HorarioDetalleDTO> horarios) {
        String nombreDocente = (g.getDocente() != null)
            ? g.getDocente().getNombreCompleto()
            : "Por asignar";
        return new GrupoOfertaDTO(
            g.getIdGrupo(),
            g.getClaveGrupo(),
            g.getMateria().getIdMateria(),
            g.getMateria().getClaveMateria(),
            g.getMateria().getNombre(),
            g.getMateria().getCreditos(),
            nombreDocente,
            g.getCupoMaximo(),
            g.getCupoOcupado(),
            g.getCupoMaximo() - g.getCupoOcupado(),
            g.getEstatus(),
            horarios
        );
    }
}