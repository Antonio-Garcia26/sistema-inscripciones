package com.nube.inscripciones.alumnos.service;

import com.nube.inscripciones.academico.entity.Alumno;
import com.nube.inscripciones.academico.entity.Cardex;
import com.nube.inscripciones.academico.dto.CitaReinscripcionDTO;
import com.nube.inscripciones.academico.dto.PeriodoDTO;
import com.nube.inscripciones.academico.repository.AlumnoRepository;
import com.nube.inscripciones.academico.repository.CardexRepository;
import com.nube.inscripciones.academico.service.AcademicoService;
import com.nube.inscripciones.alumnos.dto.CardexItemDTO;
import com.nube.inscripciones.alumnos.dto.CitaAlumnoDTO;
import com.nube.inscripciones.alumnos.dto.PerfilAlumnoDTO;
import com.nube.inscripciones.alumnos.repository.AlumnoIdentityRepository;
import java.util.List;
import java.util.NoSuchElementException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AlumnoService {

    private final AlumnoIdentityRepository identityRepository;
    private final AlumnoRepository alumnoRepository;
    private final CardexRepository cardexRepository;
    private final AcademicoService academicoService;

    public PerfilAlumnoDTO obtenerPerfil(String username) {
        Alumno alumno = findAlumno(username);
        return new PerfilAlumnoDTO(
            alumno.getNumeroControl(),
            alumno.getNombre(),
            alumno.getApellidoPaterno(),
            alumno.getApellidoMaterno(),
            alumno.getCorreoInstitucional(),
            alumno.getCarrera().getNombre(),
            alumno.getCarrera().getSiglas(),
            alumno.getSemestreActual(),
            alumno.getPromedioGeneral(),
            alumno.getPromedioPeriodoAnterior(),
            alumno.getCreditosAcumulados(),
            alumno.getMateriasReprobadasPendientes(),
            alumno.getEnCursoEspecial(),
            alumno.getEstatusAcademico()
        );
    }

    public List<CardexItemDTO> obtenerCardex(String username) {
        String numeroControl = findNumeroControl(username);
        return cardexRepository.findHistorialPorAlumno(numeroControl).stream()
            .map(this::toCardexItem)
            .toList();
    }

    public CitaAlumnoDTO obtenerCita(String username) {
        String numeroControl = findNumeroControl(username);

        PeriodoDTO periodo;
        try {
            periodo = academicoService.obtenerPeriodoActivo();
        } catch (NoSuchElementException exception) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "No existe un periodo académico activo."
            );
        }

        try {
            CitaReinscripcionDTO cita = academicoService.obtenerCitaAlumno(
                periodo.idPeriodo(),
                numeroControl
            );
            return CitaAlumnoDTO.from(cita);
        } catch (NoSuchElementException exception) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "No se encontró una cita para el periodo activo."
            );
        }
    }

    private Alumno findAlumno(String username) {
        String numeroControl = findNumeroControl(username);
        return alumnoRepository.findById(numeroControl)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "No se encontró el perfil del alumno autenticado."
            ));
    }

    private String findNumeroControl(String username) {
        return identityRepository.findActiveNumeroControlByUsername(username)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "No se encontró el perfil del alumno autenticado."
            ));
    }

    private CardexItemDTO toCardexItem(Cardex registro) {
        return new CardexItemDTO(
            registro.getIdCardex(),
            registro.getMateria().getClaveMateria(),
            registro.getMateria().getNombre(),
            registro.getMateria().getCreditos(),
            registro.getPeriodo().getClavePeriodo(),
            registro.getPeriodo().getNombre(),
            registro.getPeriodo().getFechaInicio(),
            registro.getPeriodo().getFechaFin(),
            registro.getCalificacion(),
            registro.getOportunidad(),
            registro.getAcreditada()
        );
    }
}
