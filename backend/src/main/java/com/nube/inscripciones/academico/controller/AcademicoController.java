package com.nube.inscripciones.academico.controller;

import com.nube.inscripciones.academico.dto.*;
import com.nube.inscripciones.academico.entity.HistorialReprogramacion;
import com.nube.inscripciones.academico.service.AcademicoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/academico")
@RequiredArgsConstructor
public class AcademicoController {

    private final AcademicoService academicoService;

    @GetMapping("/periodos")
    public ResponseEntity<List<PeriodoDTO>> listarPeriodos() {
        return ResponseEntity.ok(academicoService.listarPeriodos());
    }

    @GetMapping("/periodos/activo")
    public ResponseEntity<?> obtenerPeriodoActivo() {
        try {
            return ResponseEntity.ok(academicoService.obtenerPeriodoActivo());
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", ex.getMessage()));
        }
    }

    @GetMapping("/carreras")
    public ResponseEntity<List<CarreraDTO>> listarCarreras() {
        return ResponseEntity.ok(academicoService.listarCarrerasActivas());
    }

    @GetMapping("/carreras/{idCarrera}/reticula")
    public ResponseEntity<?> obtenerReticula(@PathVariable Integer idCarrera) {
        try {
            return ResponseEntity.ok(academicoService.obtenerReticulaPorCarrera(idCarrera));
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", ex.getMessage()));
        }
    }

    @GetMapping("/oferta")
    public ResponseEntity<List<GrupoOfertaDTO>> obtenerOferta(
        @RequestParam Integer idPeriodo,
        @RequestParam Integer idCarrera
    ) {
        return ResponseEntity.ok(academicoService.obtenerOfertaAcademica(idPeriodo, idCarrera));
    }

    @GetMapping("/citas/alumno/{numeroControl}")
    public ResponseEntity<?> obtenerCitaAlumno(
        @PathVariable String numeroControl,
        @RequestParam Integer idPeriodo
    ) {
        try {
            return ResponseEntity.ok(academicoService.obtenerCitaAlumno(idPeriodo, numeroControl));
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", ex.getMessage()));
        }
    }

    @GetMapping("/citas/periodo/{idPeriodo}")
    public ResponseEntity<List<CitaReinscripcionDTO>> listarCitasPeriodo(@PathVariable Integer idPeriodo) {
        return ResponseEntity.ok(academicoService.listarCitasPorPeriodo(idPeriodo));
    }

    @PostMapping("/citas/asignar")
    public ResponseEntity<?> asignarCitas(@RequestBody AsignarCitasRequest request) {
        try {
            academicoService.asignarCitasMasivas(request);
            return ResponseEntity.ok(Map.of("mensaje", "Citas asignadas correctamente para el periodo."));
        } catch (Exception ex) {
            return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
        }
    }

    @PutMapping("/citas/{idCita}/reprogramar")
    public ResponseEntity<?> reprogramarCita(
        @PathVariable Integer idCita,
        @RequestBody ReprogramarCitaRequest request
    ) {
        try {
            return ResponseEntity.ok(academicoService.reprogramarCita(idCita, request));
        } catch (NoSuchElementException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", ex.getMessage()));
        } catch (Exception ex) {
            return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
        }
    }

    @GetMapping("/citas/{idCita}/historial")
    public ResponseEntity<List<HistorialReprogramacion>> obtenerHistorialCita(@PathVariable Integer idCita) {
        return ResponseEntity.ok(academicoService.obtenerHistorialReprogramaciones(idCita));
    }
}