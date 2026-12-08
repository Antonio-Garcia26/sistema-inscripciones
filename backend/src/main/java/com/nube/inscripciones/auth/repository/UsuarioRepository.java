package com.nube.inscripciones.auth.repository;

import com.nube.inscripciones.auth.entity.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Integer> {

    Optional<Usuario> findByUsername(String username);

    // Si nombre_completo es null (alumno sin nombre en tabla usuarios),
    // hace JOIN con alumnos para armar el nombre completo.
    @Query(value = """
        SELECT COALESCE(
            u.nombre_completo,
            CONCAT_WS(' ', a.nombre, a.apellido_paterno, a.apellido_materno)
        )
        FROM usuarios u
        LEFT JOIN alumnos a ON u.numero_control = a.numero_control
        WHERE u.username = :username
        """, nativeQuery = true)
    Optional<String> resolverNombre(@Param("username") String username);
}