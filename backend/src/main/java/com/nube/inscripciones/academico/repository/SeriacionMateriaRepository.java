package com.nube.inscripciones.academico.repository;

import com.nube.inscripciones.academico.entity.SeriacionMateria;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SeriacionMateriaRepository extends JpaRepository<SeriacionMateria, Integer> {
    List<SeriacionMateria> findByCarreraIdCarreraAndMateriaObjetivoIdMateria(Integer idCarrera, Integer idMateriaObjetivo);
    List<SeriacionMateria> findByCarreraIdCarrera(Integer idCarrera);
}