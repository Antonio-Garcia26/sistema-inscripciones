package com.nube.inscripciones.academico.repository;

import com.nube.inscripciones.academico.entity.Carrera;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CarreraRepository extends JpaRepository<Carrera, Integer> {
    Optional<Carrera> findByClaveOficial(String claveOficial);
    Optional<Carrera> findBySiglas(String siglas);
    List<Carrera> findByActivaTrueOrderByNombreAsc();
}