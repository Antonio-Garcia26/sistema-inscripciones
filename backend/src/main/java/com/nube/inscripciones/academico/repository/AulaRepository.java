package com.nube.inscripciones.academico.repository;

import com.nube.inscripciones.academico.entity.Aula;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface AulaRepository extends JpaRepository<Aula, Integer> {
    Optional<Aula> findByEdificioAndSalon(String edificio, String salon);
    List<Aula> findAllByOrderByEdificioAscSalonAsc();
}