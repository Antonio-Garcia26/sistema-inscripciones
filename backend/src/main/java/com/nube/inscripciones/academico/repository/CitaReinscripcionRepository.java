package com.nube.inscripciones.academico.repository;

import com.nube.inscripciones.academico.entity.CitaReinscripcion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface CitaReinscripcionRepository extends JpaRepository<CitaReinscripcion, Integer> {

    Optional<CitaReinscripcion> findByPeriodoIdPeriodoAndAlumnoNumeroControl(Integer idPeriodo, String numeroControl);

    List<CitaReinscripcion> findByPeriodoIdPeriodoOrderByFechaHoraInicioAsc(Integer idPeriodo);

    @Modifying
    @Query(value = "CALL sp_asignar_citas_periodo(:idPeriodo, :fechaInicio, :alumnosPorBloque)", nativeQuery = true)
    void asignarCitasPeriodo(
        @Param("idPeriodo") Integer idPeriodo,
        @Param("fechaInicio") LocalDateTime fechaInicio,
        @Param("alumnosPorBloque") Integer alumnosPorBloque
    );

    @Modifying
    @Query(value = "CALL sp_reprogramar_cita(:idCita, :nuevaFechaInicio, :motivo, :usuarioAutoriza)", nativeQuery = true)
    void reprogramarCita(
        @Param("idCita") Integer idCita,
        @Param("nuevaFechaInicio") LocalDateTime nuevaFechaInicio,
        @Param("motivo") String motivo,
        @Param("usuarioAutoriza") String usuarioAutoriza
    );
}