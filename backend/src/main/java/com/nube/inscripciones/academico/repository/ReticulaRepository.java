package com.nube.inscripciones.academico.repository;

import com.nube.inscripciones.academico.entity.Reticula;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ReticulaRepository extends JpaRepository<Reticula, Integer> {
    List<Reticula> findByCarreraIdCarreraOrderBySemestreSugeridoAscMateriaNombreAsc(Integer idCarrera);
    List<Reticula> findByCarreraIdCarreraAndSemestreSugeridoOrderByMateriaNombreAsc(Integer idCarrera, Integer semestreSugerido);
}