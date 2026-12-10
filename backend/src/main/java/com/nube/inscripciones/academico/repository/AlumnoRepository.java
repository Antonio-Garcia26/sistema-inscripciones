package com.nube.inscripciones.academico.repository;

import com.nube.inscripciones.academico.entity.Alumno;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface AlumnoRepository extends JpaRepository<Alumno, String> {
    Optional<Alumno> findByCorreoInstitucional(String correoInstitucional);
    List<Alumno> findByCarreraIdCarreraAndEstatusAcademico(Integer idCarrera, String estatusAcademico);
}