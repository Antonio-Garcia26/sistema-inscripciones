package com.nube.inscripciones.notificaciones.controller;

import com.nube.inscripciones.notificaciones.service.NotificacionesService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@RestController
@RequestMapping("/api/notificaciones")
public class NotificacionesController {

    private final NotificacionesService service;

    public NotificacionesController(NotificacionesService service) {
        this.service = service;
    }

    @GetMapping("/me")
    public Map<String, Object> me(@AuthenticationPrincipal UserDetails user) {
        return lower(service.me(user.getUsername()));
    }

    @GetMapping("/estudiante")
    public List> notificaciones(@AuthenticationPrincipal UserDetails u) {
        return service.notificaciones(u.getUsername());
    }

    @PatchMapping("/estudiante/{id}/leida")
    public ResponseEntity<Void> leida(@PathVariable long id, @AuthenticationPrincipal UserDetails u) {
        service.marcarLeida(id, u.getUsername());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/estudiante/citas")
    public List> citas(@AuthenticationPrincipal UserDetails u) {
        return service.citas(u.getUsername());
    }

    @GetMapping("/estudiante/comprobantes")
    public List> comprobantes(@AuthenticationPrincipal UserDetails u) {
        return service.comprobantes(u.getUsername());
    }

    @GetMapping(value = "/estudiante/comprobantes/{id}/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> pdfEstudiante(@PathVariable long id, @AuthenticationPrincipal UserDetails u) {
        return pdf(service.pdf(id, u.getUsername(), false), "comprobante-" + id + ".pdf");
    }

    @PostMapping("/estudiante/comprobantes/{id}/correo")
    public Map<String, Object> enviarEstudiante(@PathVariable long id, @AuthenticationPrincipal UserDetails u) {
        return service.enviarComprobante(id, u.getUsername(), false);
    }

    @GetMapping(value = "/estudiante/horario.pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> horario(@AuthenticationPrincipal UserDetails u) {
        var docs = service.comprobantes(u.getUsername()).stream()
                .filter(x -> "HORARIO".equals(x.get("tipo")))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Todavia no hay un horario recibido del equipo academico"));
        long id = ((Number) docs.get("id")).longValue();
        return pdf(service.pdf(id, u.getUsername(), false), "horario-" + u.getUsername() + ".pdf");
    }

    // Endpoints Administrativos
    @GetMapping("/admin/resumen")
    public Map<String, Object> resumen() {
        return service.resumen();
    }

    @GetMapping("/admin/estudiantes")
    public List> estudiantes() {
        return service.estudiantes();
    }

    @GetMapping("/admin/citas")
    public List> citasAdmin() {
        return service.citas(null);
    }

    @GetMapping("/admin/lista")
    public List> avisosAdmin() {
        return service.adminNotificaciones();
    }

    @GetMapping("/admin/comprobantes")
    public List> comprobantesAdmin() {
        return service.comprobantesAdmin();
    }

    @GetMapping("/admin/correos")
    public List> correos() {
        return service.envios();
    }

    @GetMapping(value = "/admin/comprobantes/{id}/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> pdfAdmin(@PathVariable long id) {
        return pdf(service.pdf(id, null, true), "comprobante-" + id + ".pdf");
    }

    @PostMapping("/admin/comprobantes/{id}/correo")
    public Map<String, Object> enviarAdmin(@PathVariable long id) {
        return service.enviarComprobante(id, null, true);
    }

    @PostMapping("/admin/correos/{id}/reintentar")
    public Map<String, Object> reintentar(@PathVariable long id) {
        return service.reintentarEnvio(id);
    }

    // Contratos de integración entre módulos
    @PostMapping("/integracion/citas")
    public Map<String, Object> cita(@RequestBody Map<String, Object> r) {
        return lower(service.recibirCita(r));
    }

    @PostMapping("/integracion/reprogramaciones")
    public Map<String, Object> reprogramacion(@RequestBody Map<String, Object> r) {
        return service.recibirReprogramacion(r);
    }

    @PostMapping("/integracion/pagos-confirmados")
    public Map<String, Object> pago(@RequestBody Map<String, Object> r) {
        return lower(service.recibirPago(r));
    }

    @PostMapping("/integracion/horarios")
    public Map<String, Object> horario(@RequestBody Map<String, Object> r) {
        return lower(service.recibirHorario(r));
    }

    private Map<String, Object> lower(Map<String, Object> r) {
        Map<String, Object> m = new LinkedHashMap<>();
        r.forEach((k, v) -> m.put(k.toLowerCase(Locale.ROOT), v));
        return m;
    }

    private ResponseEntity<byte[]> pdf(byte[] body, String filename) {
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .body(body);
    }
}