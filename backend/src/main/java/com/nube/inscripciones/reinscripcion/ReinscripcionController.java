package com.nube.inscripciones.reinscripcion;

import java.security.Principal;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/reinscripcion/{periodo}")
public class ReinscripcionController {

    private static final String PERIODO_DEMO = "DEMO";
    private static final String ALUMNO_DEMO = "alumno-demostracion";
    private final ReinscripcionService servicio;
    private final boolean demoHabilitada;

    public ReinscripcionController(ReinscripcionService servicio,
            @Value("${reinscripcion.demo:false}") boolean demoHabilitada) {
        this.servicio = servicio;
        this.demoHabilitada = demoHabilitada;
    }

    @GetMapping
    public ReinscripcionService.Carga consultar(Principal usuario, @PathVariable String periodo) {
        return servicio.consultar(alumno(usuario, periodo), periodo);
    }

    @PutMapping("/grupos/{grupo}")
    public ReinscripcionService.Carga agregar(Principal usuario, @PathVariable String periodo, @PathVariable long grupo) {
        return servicio.agregar(alumno(usuario, periodo), periodo, grupo);
    }

    @DeleteMapping("/grupos/{grupo}")
    public ReinscripcionService.Carga quitar(Principal usuario, @PathVariable String periodo, @PathVariable long grupo) {
        return servicio.quitar(alumno(usuario, periodo), periodo, grupo);
    }

    @PostMapping("/bloques/{bloque}/inscribir")
    public ReinscripcionService.Carga inscribirBloque(Principal usuario, @PathVariable String periodo, @PathVariable long bloque) {
        return servicio.inscribirBloque(alumno(usuario, periodo), periodo, bloque);
    }

    @PostMapping("/finalizar")
    public ReinscripcionService.Carga finalizar(Principal usuario, @PathVariable String periodo) {
        return servicio.finalizar(alumno(usuario, periodo), periodo);
    }

    @PostMapping("/reiniciar-demo")
    public ReinscripcionService.Carga reiniciarDemo(@PathVariable String periodo) {
        if (!esDemo(periodo)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Demostración no disponible");
        }
        return servicio.reiniciarDemo(ALUMNO_DEMO, PERIODO_DEMO);
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<Map<String, String>> error(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode()).body(Map.of("mensaje", error.getReason()));
    }

    private boolean esDemo(String periodo) {
        return demoHabilitada && PERIODO_DEMO.equals(periodo);
    }

    private String alumno(Principal usuario, String periodo) {
        if (esDemo(periodo)) {
            return ALUMNO_DEMO;
        }
        if (usuario == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Inicia sesión para consultar tu reinscripción");
        }
        return usuario.getName();
    }
}
