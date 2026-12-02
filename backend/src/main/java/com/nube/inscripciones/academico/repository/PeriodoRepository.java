package com.nube.inscripciones.academico.repository;

import com.nube.inscripciones.academico.entity.Periodo;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PeriodoRepository extends JpaRepository<Periodo, Integer> {
    Optional<Periodo> findByClavePeriodo(String clavePeriodo);
    Optional<Periodo> findFirstByEstatusOrderByFechaInicioDesc(String estatus);
    List<Periodo> findAllByOrderByFechaInicioDesc();
}