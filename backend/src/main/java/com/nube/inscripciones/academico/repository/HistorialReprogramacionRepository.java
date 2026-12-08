package com.nube.inscripciones.academico.repository;

import com.nube.inscripciones.academico.entity.HistorialReprogramacion;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface HistorialReprogramacionRepository extends JpaRepository<HistorialReprogramacion, Integer> {
    List<HistorialReprogramacion> findByCitaIdCitaOrderByFechaRegistroDesc(Integer idCita);
}