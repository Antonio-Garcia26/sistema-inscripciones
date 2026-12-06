package com.nube.inscripciones.alumnos.repository;

import com.nube.inscripciones.academico.entity.Alumno;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

public interface AlumnoIdentityRepository extends Repository<Alumno, String> {

    @Query(value = """
        SELECT u.numero_control
        FROM usuarios u
        WHERE u.username = :username
          AND u.rol = 'ALUMNO'
          AND u.activo = TRUE
          AND u.numero_control IS NOT NULL
        """, nativeQuery = true)
    Optional<String> findActiveNumeroControlByUsername(@Param("username") String username);
}
