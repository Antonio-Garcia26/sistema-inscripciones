package com.nube.inscripciones.alumnos.controller;

import com.nube.inscripciones.alumnos.dto.CardexItemDTO;
import com.nube.inscripciones.alumnos.dto.CitaAlumnoDTO;
import com.nube.inscripciones.alumnos.dto.PerfilAlumnoDTO;
import com.nube.inscripciones.alumnos.service.AlumnoService;
import com.nube.inscripciones.reinscripcion.ReinscripcionService;
import java.security.Principal;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/alumnos/me")
@PreAuthorize("hasRole('ALUMNO')")
@RequiredArgsConstructor
public class AlumnoController {

    private final AlumnoService alumnoService;
    private final ReinscripcionService reinscripcionService;

    @GetMapping
    public PerfilAlumnoDTO obtenerPerfil(Principal principal) {
        return alumnoService.obtenerPerfil(principal.getName());
    }

    @GetMapping("/cardex")
    public List<CardexItemDTO> obtenerCardex(Principal principal) {
        return alumnoService.obtenerCardex(principal.getName());
    }

    @GetMapping("/cita")
    public CitaAlumnoDTO obtenerCita(Principal principal) {
        return alumnoService.obtenerCita(principal.getName());
    }

    @GetMapping("/horario")
    public ReinscripcionService.HorarioInscritoDTO obtenerHorario(Principal principal) {
        return reinscripcionService.obtenerHorarioInscrito(principal.getName());
    }
}
