package com.nube.inscripciones.academico.dto;

import com.nube.inscripciones.academico.entity.Carrera;

public record CarreraDTO(
    Integer idCarrera,
    String claveOficial,
    String nombre,
    String siglas,
    Integer creditosTotales,
    Boolean activa
) {
    public static CarreraDTO fromEntity(Carrera c) {
        return new CarreraDTO(
            c.getIdCarrera(),
            c.getClaveOficial(),
            c.getNombre(),
            c.getSiglas(),
            c.getCreditosTotales(),
            c.getActiva()
        );
    }
}