package com.nube.inscripciones.academico.repository;

import com.nube.inscripciones.academico.entity.BloqueHorario;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BloqueHorarioRepository extends JpaRepository<BloqueHorario, Integer> {
    List<BloqueHorario> findAllByOrderByHoraInicioAsc();
    List<BloqueHorario> findByTurnoOrderByHoraInicioAsc(String turno);
}