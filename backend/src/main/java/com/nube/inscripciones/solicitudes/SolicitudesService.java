package com.nube.inscripciones.solicitudes;

import static org.springframework.http.HttpStatus.BAD_GATEWAY;
import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.CONFLICT;
import static org.springframework.http.HttpStatus.NOT_FOUND;
import static org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.nube.inscripciones.pagos.service.PagosService;
import com.nube.inscripciones.solicitudes.IntegracionSolicitudes.Alumno;
import com.nube.inscripciones.solicitudes.SolicitudesController.AtencionEntrada;
import com.nube.inscripciones.solicitudes.SolicitudesController.CasoEntrada;
import com.nube.inscripciones.solicitudes.SolicitudesController.FacturaEntrada;
import com.nube.inscripciones.solicitudes.SolicitudesController.HorarioEntrada;

@Service
public class SolicitudesService {
    private static final String ORDEN = """
        id, adeudo_id, referencia, monto_centavos, moneda, vence_en, concepto,
        alumno_nombre, alumno_matricula, alumno_carrera, alumno_correo, periodo, creada_en,
        vence_en > CURRENT_TIMESTAMP AS vigente
        """;
    private static final String FACTURA = "folio, pago_id, estado, creada_en";
    private static final String CASO = """
        folio, alumno_nombre, alumno_matricula, asunto, descripcion,
        estado, respuesta, creado_en, actualizado_en, version, cita_inicio
        """;

    private static final ZoneId HORA_LOCAL = ZoneId.of("America/Mexico_City");
    private final JdbcTemplate db;
    private final ObjectProvider<IntegracionSolicitudes> integraciones;
    private final IntegracionSolicitudes datosAcademicos;

    public SolicitudesService(JdbcTemplate db, ObjectProvider<IntegracionSolicitudes> integraciones,
                               PagosService pagos) {
        this.db = db;
        this.integraciones = integraciones;
        this.datosAcademicos = new DatosAcademicosSolicitudes(db, pagos);
    }

    public Map<String, Object> panel(String usuario) {
        var integracion = integracion();
        Alumno alumno = alumno(integracion, usuario);
        var perfil = new LinkedHashMap<String, Object>();
        perfil.put("nombre", alumno.nombre());
        perfil.put("matricula", alumno.matricula());
        perfil.put("carrera", alumno.carrera());
        perfil.put("correo", alumno.correo());
        perfil.put("periodo", alumno.periodo());
        perfil.put("semestre", alumno.semestre());
        perfil.put("estatus", alumno.estatus());
        return Map.of(
            "alumno", perfil,
            "emisionDisponible", integracion.emisionDisponible(),
            "facturacionDisponible", integracion.facturacionDisponible(),
            "adeudos", integracion.adeudos(alumno.id()),
            "pagos", integracion.pagosConciliados(alumno.id()),
            "ordenes", db.queryForList("SELECT " + ORDEN + """
                FROM solicitudes.orden_pago WHERE alumno_id = ? ORDER BY creada_en DESC
                """, alumno.id()),
            "facturas", db.queryForList("SELECT " + FACTURA + """
                 FROM solicitudes.factura WHERE alumno_id = ? ORDER BY creada_en DESC
                """, alumno.id()),
            "casos", db.queryForList("SELECT " + CASO + """
                FROM solicitudes.caso_critico WHERE alumno_id = ? ORDER BY creado_en DESC
                """, alumno.id())
        );
    }

    public Map<String, Object> orden(String usuario, String adeudoId) {
        String adeudo = texto(adeudoId, 128);
        var integracion = integracion();
        Alumno alumno = alumno(integracion, usuario);
        var referencia = integracion.emitirReferencia(alumno.id(), adeudo);
        if (referencia == null || referencia.lineaCaptura() == null || referencia.lineaCaptura().isBlank()
            || referencia.montoCentavos() <= 0 || referencia.moneda() == null
            || !referencia.moneda().matches("[A-Z]{3}") || referencia.venceEn() == null
            || !referencia.venceEn().isAfter(OffsetDateTime.now())) {
            throw new ResponseStatusException(BAD_GATEWAY, "El servicio de pagos no devolvió una referencia vigente");
        }
        String concepto = integracion.adeudos(alumno.id()).stream()
            .filter(item -> item.id().equals(adeudo)).findFirst()
            .map(IntegracionSolicitudes.Adeudo::concepto).orElse(null);
        db.update("""
            INSERT INTO solicitudes.orden_pago (id, alumno_id, adeudo_id, referencia, monto_centavos,
                moneda, vence_en, alumno_nombre, alumno_matricula, alumno_carrera, alumno_correo, periodo, concepto)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT (referencia) DO NOTHING
            """, UUID.randomUUID(), alumno.id(), adeudo, referencia.lineaCaptura(),
            referencia.montoCentavos(), referencia.moneda(), referencia.venceEn(),
            alumno.nombre(), alumno.matricula(), alumno.carrera(), alumno.correo(), alumno.periodo(), concepto);
        var ordenes = db.queryForList("SELECT " + ORDEN + """
            FROM solicitudes.orden_pago WHERE alumno_id = ? AND adeudo_id = ? AND referencia = ?
            """, alumno.id(), adeudo, referencia.lineaCaptura());
        if (ordenes.isEmpty()) {
            throw new ResponseStatusException(CONFLICT, "La referencia pertenece a otra orden");
        }
        return ordenes.getFirst();
    }

    public Map<String, Object> factura(String usuario, FacturaEntrada entrada) {
        if (!integracion().facturacionDisponible()) {
            throw new ResponseStatusException(SERVICE_UNAVAILABLE, "La validación de pagos para facturación aún no está conectada");
        }
        String pago = texto(entrada.pagoId(), 128);
        String rfc = formato(entrada.rfc(), "[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}", "RFC");
        String razon = texto(entrada.razonSocial(), 200);
        String cp = formato(entrada.codigoPostal(), "[0-9]{5}", "código postal");
        String regimen = formato(entrada.regimenFiscal(), "[0-9]{3}", "régimen fiscal");
        String uso = formato(entrada.usoCfdi(), "[A-Z0-9]{3}", "uso de CFDI");
        String correo = texto(entrada.correo(), 254);
        if (!correo.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")) {
            throw new ResponseStatusException(BAD_REQUEST, "Correo inválido");
        }
        var integracion = integracion();
        Alumno alumno = alumno(integracion, usuario);
        if (integracion.pagosConciliados(alumno.id()).stream().noneMatch(p -> p.id().equals(pago))) {
            throw new ResponseStatusException(NOT_FOUND, "Pago conciliado no disponible");
        }
        var filas = db.queryForList("""
            INSERT INTO solicitudes.factura (folio, alumno_id, pago_id, rfc, razon_social,
                codigo_postal, regimen_fiscal, uso_cfdi, correo)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT (pago_id) DO NOTHING
            RETURNING
            """ + FACTURA, UUID.randomUUID(), alumno.id(), pago, rfc, razon, cp, regimen, uso, correo);
        if (filas.isEmpty()) {
            throw new ResponseStatusException(CONFLICT, "Ya existe una solicitud de factura para este pago");
        }
        return filas.getFirst();
    }

    public Map<String, Object> caso(String usuario, CasoEntrada entrada) {
        String asunto = texto(entrada.asunto(), 120);
        String descripcion = texto(entrada.descripcion(), 2000);
        Alumno alumno = alumno(integracion(), usuario);
        return db.queryForMap("""
            INSERT INTO solicitudes.caso_critico (folio, alumno_id, alumno_nombre, alumno_matricula, asunto, descripcion)
            VALUES (?, ?, ?, ?, ?, ?) RETURNING
            """ + CASO, UUID.randomUUID(), alumno.id(), alumno.nombre(), alumno.matricula(), asunto, descripcion);
    }

    public Map<String, List<Map<String, Object>>> bandejaCompleta() {
        return Map.of(
            "casos", bandeja(),
            "facturas", db.queryForList("""
                SELECT f.folio, f.pago_id, f.estado, f.creada_en,
                       COALESCE(concat_ws(' ', a.nombre, a.apellido_paterno, a.apellido_materno),
                                f.alumno_id) AS alumno_nombre,
                       f.alumno_id AS alumno_matricula
                FROM solicitudes.factura f
                LEFT JOIN public.alumnos a ON a.numero_control = f.alumno_id
                ORDER BY f.creada_en DESC
                """),
            "ordenes", db.queryForList("""
                SELECT o.id, o.adeudo_id, o.referencia, o.monto_centavos, o.moneda, o.vence_en,
                       o.concepto, o.alumno_nombre, o.alumno_matricula, o.creada_en,
                       o.vence_en > CURRENT_TIMESTAMP AS vigente
                FROM solicitudes.orden_pago o ORDER BY o.creada_en DESC
                """)
        );
    }

    public List<Map<String, Object>> bandeja() {
        return db.queryForList("SELECT " + CASO + """
            FROM solicitudes.caso_critico
            ORDER BY CASE estado WHEN 'RECIBIDO' THEN 0 WHEN 'EN_REVISION' THEN 1 ELSE 2 END, creado_en DESC
            """);
    }

    public Map<String, Object> atender(String coordinador, UUID folio, AtencionEntrada entrada) {
        String estado = texto(entrada.estado(), 20);
        String previo = switch (estado) {
            case "EN_REVISION" -> "RECIBIDO";
            case "RESUELTO" -> "EN_REVISION";
            default -> throw new ResponseStatusException(BAD_REQUEST, "Estado no permitido");
        };
        if (entrada.version() == null || entrada.version() < 0) {
            throw new ResponseStatusException(BAD_REQUEST, "Versión de caso inválida");
        }
        String respuesta = "RESUELTO".equals(estado) ? texto(entrada.respuesta(), 2000) : null;
        var filas = db.queryForList("""
            UPDATE solicitudes.caso_critico
            SET estado = ?, respuesta = ?, coordinador_id = ?,
                actualizado_en = CURRENT_TIMESTAMP, version = version + 1
            WHERE folio = ? AND version = ? AND estado = ?
              AND (? <> 'RESUELTO' OR cita_inicio IS NOT NULL)
            RETURNING
            """ + CASO, estado, respuesta, coordinador, folio, entrada.version(), previo, estado);
        if (filas.isEmpty()) {
            throw new ResponseStatusException(CONFLICT, "El caso cambió o está pendiente de horario. Actualiza la bandeja");
        }
        return filas.getFirst();
    }

    public Map<String, Object> horario(String coordinador, UUID folio, HorarioEntrada entrada) {
        if (entrada.version() == null || entrada.version() < 0) {
            throw new ResponseStatusException(BAD_REQUEST, "Versión de caso inválida");
        }
        LocalDateTime local;
        try {
            local = LocalDateTime.parse(texto(entrada.inicio(), 16));
        } catch (DateTimeParseException e) {
            throw new ResponseStatusException(BAD_REQUEST, "Selecciona una fecha y hora válidas");
        }
        if (local.getMinute() % 30 != 0 || local.getSecond() != 0) {
            throw new ResponseStatusException(BAD_REQUEST, "Selecciona un bloque de 30 minutos");
        }
        var inicio = local.atZone(HORA_LOCAL).toOffsetDateTime();
        if (!inicio.isAfter(OffsetDateTime.now())) {
            throw new ResponseStatusException(BAD_REQUEST, "El horario debe ser futuro");
        }
        try {
            var filas = db.queryForList("""
                UPDATE solicitudes.caso_critico
                SET estado = 'EN_REVISION', cita_inicio = ?, cita_coordinador = ?,
                    coordinador_id = ?, actualizado_en = CURRENT_TIMESTAMP, version = version + 1
                WHERE folio = ? AND version = ? AND estado IN ('RECIBIDO', 'EN_REVISION')
                RETURNING
                """ + CASO, inicio, coordinador, coordinador, folio, entrada.version());
            if (filas.isEmpty()) {
                throw new ResponseStatusException(CONFLICT, "El caso cambió. Actualiza la bandeja");
            }
            return filas.getFirst();
        } catch (DuplicateKeyException e) {
            throw new ResponseStatusException(CONFLICT, "Ese horario ya está ocupado para el alumno o el coordinador");
        }
    }

    private IntegracionSolicitudes integracion() {
        return integraciones.getIfAvailable(() -> datosAcademicos);
    }

    private static Alumno alumno(IntegracionSolicitudes integracion, String usuario) {
        Alumno alumno = integracion.alumno(usuario);
        if (alumno == null) {
            throw new ResponseStatusException(NOT_FOUND, "No se encontró el perfil de alumno");
        }
        return alumno;
    }

    private static String texto(String valor, int maximo) {
        if (valor == null || valor.isBlank() || valor.strip().length() > maximo) {
            throw new ResponseStatusException(BAD_REQUEST, "Campo obligatorio o longitud inválida");
        }
        return valor.strip();
    }

    private static String formato(String valor, String patron, String campo) {
        String normalizado = texto(valor, 30).toUpperCase(Locale.ROOT);
        if (!normalizado.matches(patron)) {
            throw new ResponseStatusException(BAD_REQUEST, "Formato inválido para " + campo);
        }
        return normalizado;
    }
}
