package com.nube.inscripciones.academico.repository;

import com.nube.inscripciones.academico.entity.Grupo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface GrupoRepository extends JpaRepository<Grupo, Integer> {

    List<Grupo> findByPeriodoIdPeriodoAndEstatusOrderByMateriaNombreAscClaveGrupoAsc(Integer idPeriodo, String estatus);

    List<Grupo> findByPeriodoIdPeriodoAndMateriaIdMateriaAndEstatus(Integer idPeriodo, Integer idMateria, String estatus);

    @Query("""
        SELECT g FROM Grupo g
        JOIN FETCH g.materia m
        LEFT JOIN FETCH g.docente d
        JOIN Reticula r ON r.materia.idMateria = m.idMateria
        WHERE g.periodo.idPeriodo = :idPeriodo
          AND r.carrera.idCarrera = :idCarrera
          AND g.estatus = 'ABIERTO'
        ORDER BY r.semestreSugerido ASC, m.nombre ASC, g.claveGrupo ASC
    """)
    List<Grupo> findOfertaAbiertaPorPeriodoYCarrera(@Param("idPeriodo") Integer idPeriodo, @Param("idCarrera") Integer idCarrera);
}