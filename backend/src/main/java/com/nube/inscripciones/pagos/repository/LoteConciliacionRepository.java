package com.nube.inscripciones.pagos.repository;

import com.nube.inscripciones.pagos.entity.LoteConciliacion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LoteConciliacionRepository extends JpaRepository<LoteConciliacion, Integer> {
    List<LoteConciliacion> findAllByOrderByFechaCargaDesc();
}
