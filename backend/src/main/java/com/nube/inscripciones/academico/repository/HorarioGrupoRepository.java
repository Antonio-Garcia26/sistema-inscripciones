package com.nube.inscripciones.academico.repository;

import com.nube.inscripciones.academico.entity.HorarioGrupo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface HorarioGrupoRepository extends JpaRepository<HorarioGrupo, Integer> {

    @Query("""
        SELECT h FROM HorarioGrupo h
        JOIN FETCH h.aula
        JOIN FETCH h.bloque
        WHERE h.grupo.idGrupo = :idGrupo
        ORDER BY h.diaSemana ASC, h.bloque.horaInicio ASC
    """)
    List<HorarioGrupo> findDetallePorGrupo(@Param("idGrupo") Integer idGrupo);

    @Query("""
        SELECT h FROM HorarioGrupo h
        JOIN FETCH h.aula
        JOIN FETCH h.bloque
        WHERE h.grupo.idGrupo IN :idsGrupos
        ORDER BY h.grupo.idGrupo ASC, h.diaSemana ASC, h.bloque.horaInicio ASC
    """)
    List<HorarioGrupo> findDetallePorGrupos(@Param("idsGrupos") List<Integer> idsGrupos);
}