package com.nube.inscripciones.solicitudes;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.security.Principal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

import com.nube.inscripciones.solicitudes.SolicitudesController.AtencionEntrada;
import com.nube.inscripciones.solicitudes.SolicitudesController.CasoEntrada;
import com.nube.inscripciones.solicitudes.SolicitudesController.FacturaEntrada;
import com.nube.inscripciones.solicitudes.SolicitudesController.OrdenEntrada;
import com.nube.inscripciones.solicitudes.SolicitudesController.HorarioEntrada;

@SpringBootTest(classes = {
    com.nube.inscripciones.InscripcionesApplication.class,
    SolicitudesIntegrationTest.DatosFicticios.class
})
@EnabledIfEnvironmentVariable(named = "SOLICITUDES_PROBAR_POSTGRES", matches = "1")
class SolicitudesIntegrationTest {
    @Autowired
    SolicitudesController controller;

    @Autowired
    JdbcTemplate db;

    @AfterEach
    void cerrarSesion() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void ordenFacturaYCasoConSeparacionDeAlumnosYCoordinacion() {
        Principal alumno = autenticar("alumno-a", "ALUMNO");
        var orden = controller.orden(alumno, new OrdenEntrada("ADEUDO-A"));
        assertEquals("PRUEBA-SIN-VALOR-BANCARIO", orden.get("referencia"));
        assertEquals("A-001", orden.get("alumno_matricula"));
        assertEquals(125000L, orden.get("monto_centavos"));
        assertEquals(true, orden.get("vigente"));
        assertEquals(orden.get("id"), controller.orden(alumno, new OrdenEntrada("ADEUDO-A")).get("id"));

        var entrada = new FacturaEntrada("PAGO-A", "XAXX010101000", "Alumno de prueba",
            "50000", "616", "S01", "prueba@example.invalid");
        assertEquals("RECIBIDA", controller.factura(alumno, entrada).get("estado"));
        assertEquals(409, assertThrows(ResponseStatusException.class,
            () -> controller.factura(alumno, entrada)).getStatusCode().value());

        var caso = controller.caso(alumno, new CasoEntrada("Incidencia de prueba", "Detalle de la incidencia"));
        UUID folio = (UUID) caso.get("folio");
        assertEquals("RECIBIDO", caso.get("estado"));
        assertThrows(AccessDeniedException.class, () -> controller.bandeja());

        Principal otro = autenticar("alumno-b", "ALUMNO");
        Map<String, Object> panelAjeno = controller.panel(otro);
        for (String lista : List.of("ordenes", "facturas", "casos")) {
            assertTrue(((List<?>) panelAjeno.get(lista)).isEmpty());
        }
        assertEquals(404, assertThrows(ResponseStatusException.class,
            () -> controller.factura(otro, entrada)).getStatusCode().value());
        assertEquals(404, assertThrows(ResponseStatusException.class,
            () -> controller.orden(otro, new OrdenEntrada("ADEUDO-A"))).getStatusCode().value());

        Principal coordinador = autenticar("coordinador", "COORDINADOR");
        assertThrows(AccessDeniedException.class, () -> controller.panel(coordinador));
        assertFalse(controller.bandeja().isEmpty());
        assertEquals(409, assertThrows(ResponseStatusException.class, () ->
            controller.atender(coordinador, folio, new AtencionEntrada("RESUELTO", "Respuesta", 0)))
            .getStatusCode().value());

        String inicio = LocalDate.now(ZoneId.of("America/Mexico_City")).plusDays(1) + "T10:30";
        var revision = controller.horario(coordinador, folio, new HorarioEntrada(inicio, 0));
        assertEquals("EN_REVISION", revision.get("estado"));
        assertTrue(revision.get("cita_inicio") != null);
        assertEquals(409, assertThrows(ResponseStatusException.class, () ->
            controller.atender(coordinador, folio, new AtencionEntrada("RESUELTO", "Respuesta", 0)))
            .getStatusCode().value());
        controller.atender(coordinador, folio, new AtencionEntrada("RESUELTO", "Respuesta", 1));

        autenticar("alumno-a", "ALUMNO");
        assertEquals("RESUELTO", db.queryForObject(
            "SELECT estado FROM solicitudes.caso_critico WHERE folio = ?", String.class, folio));
        assertTrue(((List<?>) controller.panel(alumno).get("casos")).stream()
            .anyMatch(item -> item instanceof Map<?, ?> fila
                && folio.equals(fila.get("folio")) && fila.get("cita_inicio") != null
                && "Respuesta".equals(fila.get("respuesta"))));
    }

    private static Principal autenticar(String usuario, String rol) {
        var token = new TestingAuthenticationToken(usuario, null, "ROLE_" + rol);
        var contexto = SecurityContextHolder.createEmptyContext();
        contexto.setAuthentication(token);
        SecurityContextHolder.setContext(contexto);
        return token;
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class DatosFicticios {
        @Bean
        IntegracionSolicitudes integracionFicticia() {
            return new IntegracionSolicitudes() {
                public Alumno alumno(String usuario) {
                    boolean titular = usuario.equals("alumno-a");
                    return new Alumno(usuario, "Alumno de prueba", titular ? "A-001" : "A-002",
                        "Sistemas", usuario + "@example.invalid", "2026-2");
                }

                public List<Adeudo> adeudos(String alumnoId) {
                    return alumnoId.equals("alumno-a")
                        ? List.of(new Adeudo("ADEUDO-A", "Reinscripción", 125000, "MXN"))
                        : List.of();
                }

                public List<Pago> pagosConciliados(String alumnoId) {
                    return alumnoId.equals("alumno-a")
                        ? List.of(new Pago("PAGO-A", "Inscripción", 125000, "MXN"))
                        : List.of();
                }

                public Referencia emitirReferencia(String alumnoId, String adeudoId) {
                    if (!alumnoId.equals("alumno-a") || !adeudoId.equals("ADEUDO-A")) {
                        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Adeudo no disponible");
                    }
                    return new Referencia("PRUEBA-SIN-VALOR-BANCARIO", 125000, "MXN",
                        OffsetDateTime.now().plusDays(1));
                }
            };
        }
    }
}
