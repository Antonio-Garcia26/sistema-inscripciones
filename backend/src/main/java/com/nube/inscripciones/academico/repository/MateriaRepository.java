package com.nube.inscripciones.academico.repository;

import com.nube.inscripciones.academico.entity.Materia;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface MateriaRepository extends JpaRepository<Materia, Integer> {
    Optional<Materia> findByClaveMateria(String claveMateria);
    List<Materia> findByNombreContainingIgnoreCaseOrderByNombreAsc(String nombre);
}