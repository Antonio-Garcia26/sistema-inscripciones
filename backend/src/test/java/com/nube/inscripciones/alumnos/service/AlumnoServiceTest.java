package com.nube.inscripciones.alumnos.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.nube.inscripciones.academico.entity.Alumno;
import com.nube.inscripciones.academico.entity.Carrera;
import com.nube.inscripciones.academico.entity.Cardex;
import com.nube.inscripciones.academico.entity.Materia;
import com.nube.inscripciones.academico.entity.Periodo;
import com.nube.inscripciones.academico.repository.AlumnoRepository;
import com.nube.inscripciones.academico.repository.CardexRepository;
import com.nube.inscripciones.alumnos.dto.CardexItemDTO;
import com.nube.inscripciones.alumnos.dto.PerfilAlumnoDTO;
import com.nube.inscripciones.alumnos.repository.AlumnoIdentityRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class AlumnoServiceTest {

    private AlumnoIdentityRepository identityRepository;
    private AlumnoRepository alumnoRepository;
    private CardexRepository cardexRepository;
    private AlumnoService alumnoService;

    @BeforeEach
    void setUp() {
        identityRepository = mock(AlumnoIdentityRepository.class);
        alumnoRepository = mock(AlumnoRepository.class);
        cardexRepository = mock(CardexRepository.class);
        alumnoService = new AlumnoService(identityRepository, alumnoRepository, cardexRepository);
    }

    @Test
    void obtenerPerfilMapsOnlyTheAuthenticatedStudentsSchemaFields() {
        Carrera carrera = Carrera.builder()
            .nombre("Ingeniería en Sistemas Computacionales")
            .siglas("ISIC")
            .build();
        Alumno alumno = Alumno.builder()
            .numeroControl("A001")
            .nombre("Ana")
            .apellidoPaterno("Martínez")
            .apellidoMaterno("López")
            .correoInstitucional("ana@example.edu")
            .carrera(carrera)
            .semestreActual(2)
            .promedioGeneral(new BigDecimal("94.50"))
            .promedioPeriodoAnterior(new BigDecimal("95.00"))
            .creditosAcumulados(14)
            .materiasReprobadasPendientes(0)
            .enCursoEspecial(false)
            .estatusAcademico("VIGENTE")
            .build();
        when(identityRepository.findActiveNumeroControlByUsername("ana.login"))
            .thenReturn(Optional.of("A001"));
        when(alumnoRepository.findById("A001")).thenReturn(Optional.of(alumno));

        PerfilAlumnoDTO perfil = alumnoService.obtenerPerfil("ana.login");

        assertEquals("A001", perfil.numeroControl());
        assertEquals("Ana", perfil.nombre());
        assertEquals("Ingeniería en Sistemas Computacionales", perfil.nombreCarrera());
        assertEquals(new BigDecimal("94.50"), perfil.promedioGeneral());
        verify(alumnoRepository).findById("A001");
    }

    @Test
    void obtenerCardexMapsSharedAcademicRecords() {
        Materia materia = Materia.builder()
            .claveMateria("ACF-0901")
            .nombre("Cálculo Diferencial")
            .creditos(5)
            .build();
        Periodo periodo = Periodo.builder()
            .clavePeriodo("2026-1")
            .nombre("Enero - Junio 2026")
            .fechaInicio(LocalDate.of(2026, 1, 26))
            .fechaFin(LocalDate.of(2026, 6, 12))
            .build();
        Cardex registro = Cardex.builder()
            .idCardex(1)
            .materia(materia)
            .periodo(periodo)
            .calificacion(95)
            .oportunidad("ORDINARIO")
            .acreditada(true)
            .build();
        when(identityRepository.findActiveNumeroControlByUsername("ana.login"))
            .thenReturn(Optional.of("A001"));
        when(cardexRepository.findHistorialPorAlumno("A001")).thenReturn(List.of(registro));

        List<CardexItemDTO> historial = alumnoService.obtenerCardex("ana.login");

        assertEquals(1, historial.size());
        assertEquals("ACF-0901", historial.getFirst().claveMateria());
        assertEquals("2026-1", historial.getFirst().clavePeriodo());
        assertEquals(95, historial.getFirst().calificacion());
        assertEquals(true, historial.getFirst().acreditada());
        verify(cardexRepository).findHistorialPorAlumno("A001");
    }

    @Test
    void rejectsAccountsWithoutAnActiveStudentMapping() {
        when(identityRepository.findActiveNumeroControlByUsername("coordinator"))
            .thenReturn(Optional.empty());

        assertThrows(ResponseStatusException.class, () -> alumnoService.obtenerPerfil("coordinator"));
        verifyNoInteractions(alumnoRepository, cardexRepository);
    }
}
