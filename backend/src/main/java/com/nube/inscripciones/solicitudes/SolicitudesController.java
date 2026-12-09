package com.nube.inscripciones.solicitudes;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/solicitudes")
public class SolicitudesController {
    private final SolicitudesService service;

    public SolicitudesController(SolicitudesService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasRole('ALUMNO')")
    public Map<String, Object> panel(Principal usuario) {
        return service.panel(usuario.getName());
    }

    @PostMapping("/ordenes")
    @PreAuthorize("hasRole('ALUMNO')")
    public Map<String, Object> orden(Principal usuario, @RequestBody OrdenEntrada entrada) {
        return service.orden(usuario.getName(), entrada.adeudoId());
    }

    @PostMapping("/facturas")
    @PreAuthorize("hasRole('ALUMNO')")
    public Map<String, Object> factura(Principal usuario, @RequestBody FacturaEntrada entrada) {
        return service.factura(usuario.getName(), entrada);
    }

    @PostMapping("/casos")
    @PreAuthorize("hasRole('ALUMNO')")
    public Map<String, Object> caso(Principal usuario, @RequestBody CasoEntrada entrada) {
        return service.caso(usuario.getName(), entrada);
    }

    @GetMapping("/coordinacion/bandeja")
    @PreAuthorize("hasAnyRole('COORDINADOR','ADMIN')")
    public Map<String, List<Map<String, Object>>> bandejaCompleta() {
        return service.bandejaCompleta();
    }

    @GetMapping("/coordinacion/casos")
    @PreAuthorize("hasAnyRole('COORDINADOR','ADMIN')")
    public List<Map<String, Object>> bandeja() {
        return service.bandeja();
    }

    @PatchMapping("/coordinacion/casos/{folio}")
    @PreAuthorize("hasAnyRole('COORDINADOR','ADMIN')")
    public Map<String, Object> atender(Principal usuario, @PathVariable("folio") UUID folio,
                                       @RequestBody AtencionEntrada entrada) {
        return service.atender(usuario.getName(), folio, entrada);
    }

    @PatchMapping("/coordinacion/casos/{folio}/horario")
    @PreAuthorize("hasAnyRole('COORDINADOR','ADMIN')")
    public Map<String, Object> horario(Principal usuario, @PathVariable("folio") UUID folio,
                                        @RequestBody HorarioEntrada entrada) {
        return service.horario(usuario.getName(), folio, entrada);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> errorDeSolicitud(ResponseStatusException error) {
        String detalle = error.getBody().getDetail();
        return ResponseEntity.status(error.getStatusCode())
            .body(Map.of("status", error.getStatusCode().value(), "detail",
                detalle == null ? "No se pudo completar la solicitud" : detalle));
    }

    public record OrdenEntrada(String adeudoId) {}
    public record FacturaEntrada(String pagoId, String rfc, String razonSocial,
                                 String codigoPostal, String regimenFiscal, String usoCfdi,
                                 String correo) {}
    public record CasoEntrada(String asunto, String descripcion) {}
    public record HorarioEntrada(String inicio, Integer version) {}
    public record AtencionEntrada(String estado, String respuesta, Integer version) {}
}
