package com.nube.inscripciones.alumnos.service;

import com.nube.inscripciones.academico.entity.Alumno;
import com.nube.inscripciones.academico.entity.Cardex;
import com.nube.inscripciones.academico.repository.AlumnoRepository;
import com.nube.inscripciones.academico.repository.CardexRepository;
import com.nube.inscripciones.alumnos.dto.CardexItemDTO;
import com.nube.inscripciones.alumnos.dto.PerfilAlumnoDTO;
import com.nube.inscripciones.alumnos.repository.AlumnoIdentityRepository;
import java.util.List;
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
