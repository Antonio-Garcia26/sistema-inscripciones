package com.nube.inscripciones.academico.repository;

import com.nube.inscripciones.academico.entity.Docente;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface DocenteRepository extends JpaRepository<Docente, Integer> {
    Optional<Docente> findByRfc(String rfc);
    Optional<Docente> findByCorreoInstitucional(String correoInstitucional);
    List<Docente> findByActivoTrueOrderByNombreCompletoAsc();
}