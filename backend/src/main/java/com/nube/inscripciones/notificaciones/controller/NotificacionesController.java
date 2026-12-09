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

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Notificaciones y comprobantes (Equipo 8).
 *
 * La version original trabajaba sobre un esquema aislado {@code e8_*}. En la
 * integracion final se conecta al esquema compartido ({@code usuarios},
 * {@code alumnos}, {@code citas_reinscripcion}, {@code notificaciones},
 * {@code comprobantes} y {@code envios_correo}).
 */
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
    public List<Map<String, Object>> notificaciones(@AuthenticationPrincipal UserDetails u) {
        return service.notificaciones(u.getUsername());
    }

    @PatchMapping("/estudiante/{id}/leida")
    public ResponseEntity<Void> leida(@PathVariable long id, @AuthenticationPrincipal UserDetails u) {
        service.marcarLeida(id, u.getUsername());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/estudiante/citas")
    public List<Map<String, Object>> citas(@AuthenticationPrincipal UserDetails u) {
        return service.citas(u.getUsername());
    }

    @GetMapping("/estudiante/comprobantes")
    public List<Map<String, Object>> comprobantes(@AuthenticationPrincipal UserDetails u) {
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
        long id = service.comprobanteHorario(u.getUsername());
        return pdf(service.pdf(id, u.getUsername(), false), "horario-" + u.getUsername() + ".pdf");
    }

    // Endpoints administrativos
    @GetMapping("/admin/resumen")
    public Map<String, Object> resumen() {
        return service.resumen();
    }

    @GetMapping("/admin/estudiantes")
    public List<Map<String, Object>> estudiantes() {
        return service.estudiantes();
    }

    @GetMapping("/admin/citas")
    public List<Map<String, Object>> citasAdmin() {
        return service.citas(null);
    }

    @GetMapping("/admin/lista")
    public List<Map<String, Object>> avisosAdmin() {
        return service.adminNotificaciones();
    }

    @GetMapping("/admin/comprobantes")
    public List<Map<String, Object>> comprobantesAdmin() {
        return service.comprobantesAdmin();
    }

    @GetMapping("/admin/correos")
    public List<Map<String, Object>> correos() {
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

    // Contratos de integracion entre modulos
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
