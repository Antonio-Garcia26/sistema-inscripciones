package com.nube.inscripciones.academico.service;

import com.nube.inscripciones.academico.dto.*;
import com.nube.inscripciones.academico.entity.*;
import com.nube.inscripciones.academico.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AcademicoService {

    private final PeriodoRepository periodoRepository;
    private final CarreraRepository carreraRepository;
    private final ReticulaRepository reticulaRepository;
    private final SeriacionMateriaRepository seriacionRepository;
    private final GrupoRepository grupoRepository;
    private final HorarioGrupoRepository horarioGrupoRepository;
    private final CitaReinscripcionRepository citaRepository;
    private final HistorialReprogramacionRepository historialRepository;

    public List<PeriodoDTO> listarPeriodos() {
        return periodoRepository.findAllByOrderByFechaInicioDesc()
            .stream()
            .map(PeriodoDTO::fromEntity)
            .toList();
    }

    public PeriodoDTO obtenerPeriodoActivo() {
        Periodo periodo = periodoRepository.findFirstByEstatusOrderByFechaInicioDesc("ACTIVO")
            .orElseThrow(() -> new NoSuchElementException("No existe un periodo académico activo."));
        return PeriodoDTO.fromEntity(periodo);
    }

    public List<CarreraDTO> listarCarrerasActivas() {
        return carreraRepository.findByActivaTrueOrderByNombreAsc()
            .stream()
            .map(CarreraDTO::fromEntity)
            .toList();
    }

    public List<ReticulaItemDTO> obtenerReticulaPorCarrera(Integer idCarrera) {
        if (!carreraRepository.existsById(idCarrera)) {
            throw new NoSuchElementException("Carrera no encontrada con ID: " + idCarrera);
        }

        List<Reticula> reticulaList = reticulaRepository
            .findByCarreraIdCarreraOrderBySemestreSugeridoAscMateriaNombreAsc(idCarrera);

        Map<Integer, List<String>> prerrequisitosPorMateria = seriacionRepository
            .findByCarreraIdCarrera(idCarrera)
            .stream()
            .collect(Collectors.groupingBy(
                s -> s.getMateriaObjetivo().getIdMateria(),
                Collectors.mapping(s -> s.getMateriaRequisito().getClaveMateria(), Collectors.toList())
            ));

        return reticulaList.stream()
            .map(r -> ReticulaItemDTO.fromEntity(
                r,
                prerrequisitosPorMateria.getOrDefault(r.getMateria().getIdMateria(), List.of())
            ))
            .toList();
    }

    public List<GrupoOfertaDTO> obtenerOfertaAcademica(Integer idPeriodo, Integer idCarrera) {
        List<Grupo> grupos = grupoRepository.findOfertaAbiertaPorPeriodoYCarrera(idPeriodo, idCarrera);
        if (grupos.isEmpty()) {
            return List.of();
        }

        List<Integer> idsGrupos = grupos.stream().map(Grupo::getIdGrupo).toList();
        Map<Integer, List<HorarioDetalleDTO>> horariosPorGrupo = horarioGrupoRepository
            .findDetallePorGrupos(idsGrupos)
            .stream()
            .collect(Collectors.groupingBy(
                h -> h.getGrupo().getIdGrupo(),
                Collectors.mapping(HorarioDetalleDTO::fromEntity, Collectors.toList())
            ));

        return grupos.stream()
            .map(g -> GrupoOfertaDTO.fromEntity(
                g,
                horariosPorGrupo.getOrDefault(g.getIdGrupo(), List.of())
            ))
            .toList();
    }

    public CitaReinscripcionDTO obtenerCitaAlumno(Integer idPeriodo, String numeroControl) {
        CitaReinscripcion cita = citaRepository
            .findByPeriodoIdPeriodoAndAlumnoNumeroControl(idPeriodo, numeroControl)
            .orElseThrow(() -> new NoSuchElementException(
                "No se encontró cita de reinscripción para el alumno " + numeroControl + " en el periodo " + idPeriodo
            ));
        return CitaReinscripcionDTO.fromEntity(cita);
    }

    public List<CitaReinscripcionDTO> listarCitasPorPeriodo(Integer idPeriodo) {
        return citaRepository.findByPeriodoIdPeriodoOrderByFechaHoraInicioAsc(idPeriodo)
            .stream()
            .map(CitaReinscripcionDTO::fromEntity)
            .toList();
    }

    @Transactional
    public void asignarCitasMasivas(AsignarCitasRequest request) {
        if (request.idPeriodo() == null || request.fechaInicio() == null) {
            throw new IllegalArgumentException("idPeriodo y fechaInicio son obligatorios.");
        }
        int bloque = (request.alumnosPorBloque() != null && request.alumnosPorBloque() > 0)
            ? request.alumnosPorBloque()
            : 25;
        citaRepository.asignarCitasPeriodo(request.idPeriodo(), request.fechaInicio(), bloque);
    }

    @Transactional
    public CitaReinscripcionDTO reprogramarCita(Integer idCita, ReprogramarCitaRequest request) {
        if (request.nuevaFechaInicio() == null || request.motivo() == null || request.motivo().isBlank()) {
            throw new IllegalArgumentException("nuevaFechaInicio y motivo son obligatorios.");
        }
        String autoriza = (request.usuarioAutoriza() != null && !request.usuarioAutoriza().isBlank())
            ? request.usuarioAutoriza()
            : "COORDINACION_ACADEMICA";

        citaRepository.reprogramarCita(idCita, request.nuevaFechaInicio(), request.motivo(), autoriza);

        CitaReinscripcion actualizada = citaRepository.findById(idCita)
            .orElseThrow(() -> new NoSuchElementException("Cita no encontrada tras reprogramación: " + idCita));
        return CitaReinscripcionDTO.fromEntity(actualizada);
    }

    public List<HistorialReprogramacion> obtenerHistorialReprogramaciones(Integer idCita) {
        return historialRepository.findByCitaIdCitaOrderByFechaRegistroDesc(idCita);
    }
}