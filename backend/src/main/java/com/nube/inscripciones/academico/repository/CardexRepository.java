package com.nube.inscripciones.academico.repository;

import com.nube.inscripciones.academico.entity.Cardex;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface CardexRepository extends JpaRepository<Cardex, Integer> {

    @Query("""
        SELECT c FROM Cardex c
        JOIN FETCH c.materia
        JOIN FETCH c.periodo
        WHERE c.alumno.numeroControl = :numeroControl
        ORDER BY c.periodo.idPeriodo ASC, c.materia.nombre ASC
    """)
    List<Cardex> findHistorialPorAlumno(@Param("numeroControl") String numeroControl);

    boolean existsByAlumnoNumeroControlAndMateriaIdMateriaAndAcreditadaTrue(String numeroControl, Integer idMateria);
}