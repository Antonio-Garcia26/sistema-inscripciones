package com.nube.inscripciones.notificaciones.service;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * Servicio de notificaciones, comprobantes y envios de correo (Equipo 8).
 *
 * Integrado al esquema compartido del proyecto: usuarios, alumnos, carreras,
 * citas_reinscripcion, notificaciones, comprobantes y envios_correo.
 */
@Service
public class NotificacionesService {

    private final JdbcTemplate db;
    private final ObjectProvider<JavaMailSender> mailProvider;

    @Value("${spring.mail.host:}")
    private String smtpHost;

    @Value("${app.mail.from:no-reply@toluca.tecnm.mx}")
    private String from;

    public NotificacionesService(JdbcTemplate db, ObjectProvider<JavaMailSender> mailProvider) {
        this.db = db;
        this.mailProvider = mailProvider;
    }

    public Map<String, Object> me(String username) {
        var rows = db.queryForList("""
            SELECT u.username, u.rol, u.numero_control,
                   COALESCE(u.nombre_completo,
                            concat_ws(' ', a.nombre, a.apellido_paterno, a.apellido_materno)) AS nombre_completo,
                   a.correo_institucional, c.nombre AS carrera,
                   a.semestre_actual AS semestre, a.estatus_academico
              FROM usuarios u
              LEFT JOIN alumnos a ON a.numero_control = u.numero_control
              LEFT JOIN carreras c ON c.id_carrera = a.id_carrera
             WHERE u.username = ?
            """, username);
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Perfil no encontrado");
        }
        return rows.getFirst();
    }

    public List<Map<String, Object>> estudiantes() {
        return lowerRows(db.queryForList("""
            SELECT a.numero_control,
                   concat_ws(' ', a.nombre, a.apellido_paterno, a.apellido_materno) AS nombre_completo,
                   a.correo_institucional, c.nombre AS carrera,
                   a.semestre_actual AS semestre, a.estatus_academico, TRUE AS activo
              FROM alumnos a
              JOIN carreras c ON c.id_carrera = a.id_carrera
             ORDER BY a.apellido_paterno, a.apellido_materno, a.nombre
            """));
    }

    public List<Map<String, Object>> citas(String control) {
        String sql = """
            SELECT c.id_cita AS id, c.numero_control,
                   concat_ws(' ', a.nombre, a.apellido_paterno, a.apellido_materno) AS nombre_completo,
                   a.correo_institucional,
                   'Cita de reinscripcion' AS descripcion,
                   'Servicios Escolares' AS lugar,
                   c.fecha_hora_inicio AS fecha_hora, c.estatus AS estado
              FROM citas_reinscripcion c
              JOIN alumnos a ON a.numero_control = c.numero_control
            """;
        return control == null
                ? lowerRows(db.queryForList(sql + " ORDER BY c.fecha_hora_inicio"))
                : lowerRows(db.queryForList(sql + " WHERE c.numero_control = ? ORDER BY c.fecha_hora_inicio", control));
    }

    public List<Map<String, Object>> notificaciones(String username) {
        String control = controlDe(username);
        return lowerRows(db.queryForList("""
            SELECT id_notificacion AS id, numero_control, id_cita AS cita_id,
                   tipo, asunto, mensaje, leida, creado
              FROM notificaciones
             WHERE numero_control = ?
             ORDER BY creado DESC
            """, control));
    }

    public List<Map<String, Object>> comprobantes(String username) {
        String control = controlDe(username);
        return lowerRows(db.queryForList("""
            SELECT id_comprobante AS id, folio, tipo, numero_control, referencia_origen, emitido
              FROM comprobantes
             WHERE numero_control = ?
             ORDER BY emitido DESC
            """, control));
    }

    public List<Map<String, Object>> comprobantesAdmin() {
        return lowerRows(db.queryForList("""
            SELECT c.id_comprobante AS id, c.folio, c.tipo, c.numero_control,
                   concat_ws(' ', a.nombre, a.apellido_paterno, a.apellido_materno) AS nombre_completo,
                   a.correo_institucional, c.referencia_origen, c.emitido
              FROM comprobantes c
              JOIN alumnos a ON a.numero_control = c.numero_control
             ORDER BY c.emitido DESC
            """));
    }

    public List<Map<String, Object>> envios() {
        return lowerRows(db.queryForList("""
            SELECT id_envio AS id, id_comprobante AS comprobante_id, numero_control,
                   destinatario, asunto, estado, detalle, creado, enviado_en
              FROM envios_correo
             ORDER BY creado DESC
            """));
    }

    public List<Map<String, Object>> adminNotificaciones() {
        return lowerRows(db.queryForList("""
            SELECT n.id_notificacion AS id, n.numero_control,
                   concat_ws(' ', a.nombre, a.apellido_paterno, a.apellido_materno) AS nombre_completo,
                   a.correo_institucional, n.id_cita AS cita_id, n.tipo, n.asunto,
                   n.mensaje, n.leida, n.creado
              FROM notificaciones n
              JOIN alumnos a ON a.numero_control = n.numero_control
             ORDER BY n.creado DESC
            """));
    }

    public Map<String, Object> resumen() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("estudiantes", db.queryForObject("SELECT COUNT(*) FROM alumnos", Integer.class));
        m.put("citas", db.queryForObject("SELECT COUNT(*) FROM citas_reinscripcion", Integer.class));
        m.put("notificaciones", db.queryForObject("SELECT COUNT(*) FROM notificaciones", Integer.class));
        m.put("comprobantes", db.queryForObject("SELECT COUNT(*) FROM comprobantes", Integer.class));
        m.put("correosEnviados", db.queryForObject("SELECT COUNT(*) FROM envios_correo WHERE estado='ENVIADO'", Integer.class));
        m.put("smtpConfigurado", smtpHost != null && !smtpHost.isBlank());
        return m;
    }

    @Transactional
    public void marcarLeida(long id, String username) {
        String control = controlDe(username);
        int n = db.update("UPDATE notificaciones SET leida = TRUE WHERE id_notificacion = ? AND numero_control = ?", id, control);
        if (n == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Notificacion no encontrada");
        }
    }

    @Transactional
    public Map<String, Object> recibirCita(Map<String, Object> r) {
        String origin = req(r, "idOrigen");
        String control = req(r, "numeroControl");
        String desc = req(r, "descripcion");
        String lugar = req(r, "lugar");
        LocalDateTime fecha = LocalDateTime.parse(req(r, "fechaHora"));
        requireStudent(control);

        Integer periodo = db.queryForObject(
                "SELECT id_periodo FROM periodos ORDER BY (estatus = 'ACTIVO') DESC, fecha_inicio DESC LIMIT 1",
                Integer.class);
        Long citaId = db.queryForObject("""
                INSERT INTO citas_reinscripcion (id_periodo, numero_control, fecha_hora_inicio, fecha_hora_fin, estatus)
                VALUES (?, ?, ?, ?, 'PROGRAMADA')
                ON CONFLICT (id_periodo, numero_control) DO UPDATE
                   SET fecha_hora_inicio = EXCLUDED.fecha_hora_inicio,
                       fecha_hora_fin = EXCLUDED.fecha_hora_fin,
                       estatus = 'PROGRAMADA'
                RETURNING id_cita
                """, Long.class, periodo, control, fecha, fecha.plusMinutes(30));

        crearNotificacion(control, "CITA", "Cita programada",
                "Se programo tu cita: " + desc + ". Lugar: " + lugar + ". Fecha: " + fecha + ".",
                "CITA:" + origin, citaId);

        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("id", citaId);
        respuesta.put("idOrigen", origin);
        respuesta.put("numeroControl", control);
        respuesta.put("fechaHora", fecha.toString());
        return respuesta;
    }

    @Transactional
    public Map<String, Object> recibirReprogramacion(Map<String, Object> r) {
        String event = req(r, "idEvento");
        String control = req(r, "numeroControl");
        String nueva = req(r, "fechaHoraNueva");
        String anterior = req(r, "fechaHoraAnterior");
        requireStudent(control);

        Long citaId = primerLong(r.get("idOrigenCita"));
        if (citaId == null) {
            var filas = db.queryForList(
                    "SELECT id_cita FROM citas_reinscripcion WHERE numero_control = ? ORDER BY fecha_hora_inicio DESC LIMIT 1",
                    control);
            if (filas.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontro la cita de origen");
            }
            citaId = ((Number) filas.getFirst().get("id_cita")).longValue();
        }

        LocalDateTime fechaNueva = LocalDateTime.parse(nueva);
        db.update("UPDATE citas_reinscripcion SET fecha_hora_inicio = ?, fecha_hora_fin = ?, estatus = 'REPROGRAMADA' WHERE id_cita = ?",
                fechaNueva, fechaNueva.plusMinutes(30), citaId);

        String msg = "Tu cita fue reprogramada. Fecha anterior: " + anterior + ". Nueva fecha: " + nueva + ".";
        crearNotificacion(control, "REPROGRAMACION", "Aviso de reprogramacion", msg,
                "REPROGRAMACION:" + event, citaId);
        enviarAvisoCorreo(control, "Aviso de reprogramacion de cita", msg, null);

        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("registrada", true);
        respuesta.put("citaId", citaId);
        return respuesta;
    }

    @Transactional
    public Map<String, Object> recibirPago(Map<String, Object> r) {
        String ref = req(r, "referenciaOrigen");
        String control = req(r, "numeroControl");
        String concepto = String.valueOf(r.getOrDefault("concepto", "Pago escolar"));
        BigDecimal importe = new BigDecimal(String.valueOf(r.get("importe")));
        String fuente = String.valueOf(r.getOrDefault("fuente", "CONCILIACION"));
        requireStudent(control);

        if (importe.signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El importe debe ser positivo");
        }

        crearNotificacion(control, "PAGO", "Pago confirmado",
                "Se confirmo tu pago de $" + importe + " MXN (" + concepto + "). Referencia: " + ref + ".",
                "PAGO:" + ref, null);

        db.update("""
                INSERT INTO comprobantes (folio, tipo, numero_control, referencia_origen)
                SELECT ?, 'PAGO', ?, ?
                 WHERE NOT EXISTS (SELECT 1 FROM comprobantes WHERE tipo = 'PAGO' AND referencia_origen = ?)
                """, folio("PAGO"), control, ref, ref);

        return db.queryForMap("""
                SELECT id_comprobante AS id, folio, tipo, numero_control, referencia_origen, emitido
                  FROM comprobantes
                 WHERE tipo = 'PAGO' AND referencia_origen = ?
                """, ref);
    }

    @Transactional
    public Map<String, Object> recibirHorario(Map<String, Object> r) {
        String origin = req(r, "idOrigen");
        String control = req(r, "numeroControl");
        requireStudent(control);

        String ref = "HORARIO:" + origin;
        crearNotificacion(control, "HORARIO", "Horario disponible",
                "Ya esta disponible tu horario del periodo " + r.getOrDefault("periodo", "") + ".",
                ref, null);

        db.update("""
                INSERT INTO comprobantes (folio, tipo, numero_control, referencia_origen)
                SELECT ?, 'HORARIO', ?, ?
                 WHERE NOT EXISTS (SELECT 1 FROM comprobantes WHERE tipo = 'HORARIO' AND referencia_origen = ?)
                """, folio("HOR"), control, ref, ref);

        return db.queryForMap("""
                SELECT id_comprobante AS id, folio, tipo, numero_control, referencia_origen, emitido
                  FROM comprobantes
                 WHERE tipo = 'HORARIO' AND referencia_origen = ?
                """, ref);
    }

    public byte[] pdf(long id, String username, boolean admin) {
        List<Map<String, Object>> filas = admin
                ? db.queryForList("SELECT * FROM comprobantes WHERE id_comprobante = ?", id)
                : db.queryForList("SELECT * FROM comprobantes WHERE id_comprobante = ? AND numero_control = ?",
                        id, controlDe(username));
        if (filas.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Comprobante no encontrado");
        }

        Map<String, Object> c = filas.getFirst();
        String tipo = String.valueOf(c.get("tipo"));
        String control = String.valueOf(c.get("numero_control"));
        String nombre = nombreAlumno(control);

        if ("PAGO".equals(tipo)) {
            return pdfPago(c, control, nombre);
        }
        return pdfHorario(c, control, nombre);
    }

    private byte[] pdfPago(Map<String, Object> c, String control, String nombre) {
        String referencia = String.valueOf(c.get("referencia_origen"));
        List<String> lineas = new ArrayList<>(List.of(
                "Folio: " + c.get("folio"),
                "Estudiante: " + nombre,
                "Numero de control: " + control,
                "Referencia: " + referencia,
                "Fecha de emision: " + c.get("emitido")));

        var pago = db.queryForList("""
                SELECT r.linea_captura, r.monto, r.fecha_pago, r.folio_recibo, ad.concepto
                  FROM pagos.referencia_pago r
                  LEFT JOIN adeudos ad ON ad.id_adeudo = r.id_adeudo
                 WHERE r.linea_captura = ? OR r.id_referencia::text = ?
                 LIMIT 1
                """, referencia, referencia);
        if (!pago.isEmpty()) {
            var p = pago.getFirst();
            lineas.add("Concepto: " + p.getOrDefault("concepto", "Pago escolar"));
            lineas.add("Importe: $" + p.get("monto") + " MXN");
            lineas.add("Fecha de pago: " + p.getOrDefault("fecha_pago", "Registrado"));
        } else {
            lineas.add("Concepto: Pago escolar");
        }
        return makePdf("RECIBO DE PAGO ESCOLAR", lineas);
    }

    private byte[] pdfHorario(Map<String, Object> c, String control, String nombre) {
        var studentInfo = db.queryForMap("""
                SELECT a.nombre, a.apellido_paterno, a.apellido_materno, a.semestre_actual,
                       c.nombre AS nombre_carrera, c.siglas AS siglas_carrera
                  FROM alumnos a
                  JOIN carreras c ON c.id_carrera = a.id_carrera
                 WHERE a.numero_control = ?
                """, control);

        String carrera = studentInfo.get("siglas_carrera") + " - " + studentInfo.get("nombre_carrera");
        String semestre = studentInfo.get("semestre_actual") + "º Semestre";
        String folio = c != null && c.get("folio") != null ? String.valueOf(c.get("folio")) : "HOR-" + control + "-2026B";

        var bloqueInfo = db.queryForList("""
                SELECT b.clave, b.nombre
                  FROM reinscripcion.cita ci
                  JOIN reinscripcion.seleccion s ON s.cita_id = ci.id
                  JOIN reinscripcion.bloque_grupo bg ON bg.grupo_id = s.grupo_id
                  JOIN reinscripcion.bloque b ON b.id = bg.bloque_id
                 WHERE ci.alumno = ?
                 LIMIT 1
                """, control);
        String bloque = bloqueInfo.isEmpty() ? "General" : String.valueOf(bloqueInfo.getFirst().get("nombre"));

        var materias = db.queryForList("""
                SELECT DISTINCT m.id, m.nombre AS materia, g.clave AS grupo, m.creditos
                  FROM reinscripcion.cita ci
                  JOIN reinscripcion.seleccion s ON s.cita_id = ci.id
                  JOIN reinscripcion.grupo g ON g.id = s.grupo_id
                  JOIN reinscripcion.materia m ON m.id = g.materia_id
                 WHERE ci.alumno = ?
                 ORDER BY m.nombre
                """, control);

        var sesiones = db.queryForList("""
                SELECT m.nombre AS materia, g.clave AS grupo,
                       h.dia, to_char(h.hora_inicio, 'HH24:MI') AS hora_inicio,
                       to_char(h.hora_fin, 'HH24:MI') AS hora_fin, h.aula
                  FROM reinscripcion.cita ci
                  JOIN reinscripcion.seleccion s ON s.cita_id = ci.id
                  JOIN reinscripcion.grupo g ON g.id = s.grupo_id
                  JOIN reinscripcion.materia m ON m.id = g.materia_id
                  JOIN reinscripcion.horario h ON h.grupo_id = g.id
                 WHERE ci.alumno = ?
                 ORDER BY h.dia, h.hora_inicio
                """, control);

        int totalCreditos = materias.stream().mapToInt(m -> ((Number) m.get("creditos")).intValue()).sum();

        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            doc.addPage(page);

            try (PDPageContentStream s = new PDPageContentStream(doc, page)) {
                PDType1Font bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
                PDType1Font regular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
                PDType1Font italic = new PDType1Font(Standard14Fonts.FontName.HELVETICA_OBLIQUE);

                // --- 1. BANNER INSTITUCIONAL SUPERIOR ---
                s.setNonStrokingColor(0.105f, 0.223f, 0.415f); // #1B396A Azul Marino TecNM
                s.addRect(36, 720, 540, 52);
                s.fill();

                s.setNonStrokingColor(0.851f, 0.647f, 0.125f); // #D9A520 Dorado TecNM
                s.addRect(36, 716, 540, 4);
                s.fill();

                // Textos del encabezado
                s.setNonStrokingColor(1.0f, 1.0f, 1.0f);
                text(s, bold, 13, 48, 752, "TECNOLÓGICO NACIONAL DE MÉXICO · INSTITUTO TECNOLÓGICO DE TOLUCA");
                text(s, regular, 10, 48, 738, "División de Estudios Profesionales · Periodo Escolar 2026-2");
                text(s, bold, 9, 440, 726, "FOLIO: " + folio);

                // --- 2. TÍTULO DEL DOCUMENTO ---
                s.setNonStrokingColor(0.105f, 0.223f, 0.415f);
                text(s, bold, 14, 36, 694, "HORARIO OFICIAL DE CLASES Y ASIGNACIÓN ACADÉMICA");

                // --- 3. RECUADRO FICHA DEL ESTUDIANTE ---
                s.setNonStrokingColor(0.96f, 0.97f, 0.98f); // Fondo gris suave
                s.setStrokingColor(0.80f, 0.83f, 0.88f);
                s.setLineWidth(1.0f);
                s.addRect(36, 620, 540, 64);
                s.fillAndStroke();

                s.setNonStrokingColor(0.105f, 0.223f, 0.415f);
                text(s, bold, 9, 48, 668, "ESTUDIANTE:");
                text(s, regular, 9, 120, 668, nombre);

                text(s, bold, 9, 360, 668, "NO. CONTROL:");
                text(s, bold, 10, 440, 668, control);

                text(s, bold, 9, 48, 650, "CARRERA:");
                text(s, regular, 9, 120, 650, carrera);

                text(s, bold, 9, 360, 650, "SEMESTRE:");
                text(s, regular, 9, 440, 650, semestre);

                text(s, bold, 9, 48, 632, "BLOQUE:");
                text(s, regular, 9, 120, 632, bloque);

                text(s, bold, 9, 360, 632, "CRÉDITOS:");
                text(s, bold, 9, 440, 632, totalCreditos + " Créditos Totales");

                // --- 4. TABLA DE MATERIAS INSCRITAS ---
                float tableY = 595;
                s.setNonStrokingColor(0.105f, 0.223f, 0.415f);
                text(s, bold, 11, 36, tableY, "Materias Confirmadas del Semestre");

                tableY -= 16;
                // Header tabla
                s.setNonStrokingColor(0.105f, 0.223f, 0.415f);
                s.addRect(36, tableY - 4, 540, 16);
                s.fill();

                s.setNonStrokingColor(1.0f, 1.0f, 1.0f);
                text(s, bold, 8, 42, tableY, "ASIGNATURA");
                text(s, bold, 8, 380, tableY, "GRUPO");
                text(s, bold, 8, 440, tableY, "CRÉDITOS");
                text(s, bold, 8, 500, tableY, "ESTADO");

                tableY -= 15;
                boolean zebra = false;
                for (var m : materias) {
                    if (zebra) {
                        s.setNonStrokingColor(0.95f, 0.96f, 0.98f);
                        s.addRect(36, tableY - 3, 540, 14);
                        s.fill();
                    }
                    zebra = !zebra;

                    s.setNonStrokingColor(0.15f, 0.15f, 0.15f);
                    text(s, regular, 8, 42, tableY, String.valueOf(m.get("materia")));
                    text(s, regular, 8, 385, tableY, String.valueOf(m.get("grupo")));
                    text(s, regular, 8, 455, tableY, String.valueOf(m.get("creditos")));
                    s.setNonStrokingColor(0.08f, 0.45f, 0.20f); // Verde
                    text(s, bold, 8, 500, tableY, "CONFIRMADA");
                    tableY -= 14;
                }

                // --- 5. MATRIZ DE HORARIO SEMANAL ---
                tableY -= 12;
                s.setNonStrokingColor(0.105f, 0.223f, 0.415f);
                text(s, bold, 11, 36, tableY, "Distribución Semanal de Sesiones y Aulas");

                tableY -= 16;
                s.setNonStrokingColor(0.105f, 0.223f, 0.415f);
                s.addRect(36, tableY - 4, 540, 16);
                s.fill();

                s.setNonStrokingColor(1.0f, 1.0f, 1.0f);
                text(s, bold, 8, 42, tableY, "DÍA");
                text(s, bold, 8, 110, tableY, "HORARIO");
                text(s, bold, 8, 200, tableY, "ASIGNATURA");
                text(s, bold, 8, 450, tableY, "GRUPO");
                text(s, bold, 8, 510, tableY, "AULA");

                String[] dias = { "", "LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO" };
                tableY -= 14;
                zebra = false;
                for (var ses : sesiones) {
                    if (tableY < 95) break; // Límite de página
                    if (zebra) {
                        s.setNonStrokingColor(0.96f, 0.97f, 0.98f);
                        s.addRect(36, tableY - 3, 540, 13);
                        s.fill();
                    }
                    zebra = !zebra;

                    int d = ((Number) ses.get("dia")).intValue();
                    String diaNom = d >= 1 && d <= 6 ? dias[d] : "Día " + d;
                    String horarioRango = ses.get("hora_inicio") + " - " + ses.get("hora_fin") + " h";

                    s.setNonStrokingColor(0.15f, 0.15f, 0.15f);
                    text(s, bold, 7.5f, 42, tableY, diaNom);
                    text(s, regular, 7.5f, 110, tableY, horarioRango);
                    text(s, regular, 7.5f, 200, tableY, String.valueOf(ses.get("materia")));
                    text(s, regular, 7.5f, 455, tableY, String.valueOf(ses.get("grupo")));
                    s.setNonStrokingColor(0.105f, 0.223f, 0.415f);
                    text(s, bold, 7.5f, 515, tableY, String.valueOf(ses.get("aula")));

                    tableY -= 13;
                }

                // --- 6. PIE DE PÁGINA Y SELLO INSTITUCIONAL ---
                s.setStrokingColor(0.851f, 0.647f, 0.125f); // Dorado
                s.setLineWidth(1.5f);
                s.moveTo(36, 80);
                s.lineTo(576, 80);
                s.stroke();

                s.setNonStrokingColor(0.4f, 0.4f, 0.4f);
                text(s, bold, 7.5f, 36, 68, "SELLO DIGITAL TECNM / TOLUCA: " + Integer.toHexString((control + folio + totalCreditos).hashCode()).toUpperCase() + "-AUT-OFICIAL");
                text(s, italic, 7.0f, 36, 56, "Este horario oficial tiene plena validez académica. Los cambios únicamente son autorizados por la División de Estudios Profesionales.");
                text(s, regular, 7.0f, 36, 44, "Emisión: " + java.time.LocalDate.now() + " · Sistema de Reinscripciones por Bloques · ITT");
                text(s, bold, 7.5f, 450, 44, "Página 1 de 1 · COPIA OFICIAL");
            }

            doc.save(out);
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("No se pudo generar el PDF de horario", ex);
        }
    }

    public byte[] makePdf(String title, List<String> lines) {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            doc.addPage(page);
            try (PDPageContentStream s = new PDPageContentStream(doc, page)) {
                text(s, new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 18, 48, 750, "INSTITUTO TECNOLOGICO DE TOLUCA");
                text(s, new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 15, 48, 710, title);
                float y = 670;
                for (String line : lines) {
                    if (y < 70) {
                        break;
                    }
                    text(s, new PDType1Font(Standard14Fonts.FontName.HELVETICA), 10, 48, y, ascii(line));
                    y -= 24;
                }
                text(s, new PDType1Font(Standard14Fonts.FontName.HELVETICA_OBLIQUE), 8, 48, 35, "Documento generado por el sistema de servicios escolares.");
            }
            doc.save(out);
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("No se pudo generar el PDF", ex);
        }
    }

    private void text(PDPageContentStream s, PDType1Font f, float size, float x, float y, String value) throws Exception {
        s.beginText();
        s.setFont(f, size);
        s.newLineAtOffset(x, y);
        s.showText(cleanText(value));
        s.endText();
    }

    private String cleanText(String s) {
        if (s == null) return "";
        // Reemplazar caracteres especiales y asegurar caracteres válidos para Type 1 Latin
        return s.replace("·", "-")
                .replace("º", "o")
                .replace("ª", "a")
                .replace("¿", "")
                .replace("¡", "");
    }

    private String ascii(String s) {
        return cleanText(s);
    }

    @Transactional
    public Map<String, Object> enviarComprobante(long id, String username, boolean admin) {
        List<Map<String, Object>> filas = admin
                ? db.queryForList("SELECT * FROM comprobantes WHERE id_comprobante = ?", id)
                : db.queryForList("SELECT * FROM comprobantes WHERE id_comprobante = ? AND numero_control = ?",
                        id, controlDe(username));
        if (filas.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Comprobante no encontrado");
        }
        var c = filas.getFirst();
        String control = String.valueOf(c.get("numero_control"));
        String destino = correoAlumno(control);
        String asunto = "Comprobante escolar " + c.get("folio");

        String estado;
        String detalle = null;
        LocalDateTime enviado = null;
        JavaMailSender sender = mailProvider.getIfAvailable();
        if (smtpHost == null || smtpHost.isBlank() || sender == null) {
            estado = "NO_CONFIGURADO";
            detalle = "SMTP no configurado. El correo no fue enviado.";
        } else {
            try {
                var message = sender.createMimeMessage();
                var helper = new MimeMessageHelper(message, true, "UTF-8");
                helper.setFrom(from);
                helper.setTo(destino);
                helper.setSubject(asunto);
                helper.setText("Hola " + nombreAlumno(control) + ", adjuntamos tu comprobante escolar. Folio: " + c.get("folio"), false);
                helper.addAttachment(c.get("folio") + ".pdf", new ByteArrayResource(pdf(id, control, true)));
                sender.send(message);
                estado = "ENVIADO";
                enviado = LocalDateTime.now();
            } catch (Exception ex) {
                estado = "ERROR";
                detalle = ex.getMessage() == null ? "Error SMTP" : ex.getMessage().substring(0, Math.min(900, ex.getMessage().length()));
            }
        }
        db.update("""
                INSERT INTO envios_correo (id_comprobante, numero_control, destinatario, asunto, estado, detalle, creado, enviado_en)
                VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
                """, id, control, destino, asunto, estado, detalle, enviado);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("estado", estado);
        result.put("destinatario", destino);
        result.put("detalle", detalle);
        return result;
    }

    @Transactional
    public Map<String, Object> reintentarEnvio(long envioId) {
        var rows = db.queryForList("SELECT * FROM envios_correo WHERE id_envio = ?", envioId);
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Intento de correo no encontrado");
        }
        var e = rows.getFirst();
        String control = String.valueOf(e.get("numero_control"));
        Object comp = e.get("id_comprobante");
        if (comp != null) {
            return enviarComprobante(((Number) comp).longValue(), null, true);
        }
        enviarAvisoCorreo(control, String.valueOf(e.get("asunto")),
                "Reenvio solicitado por administracion: " + e.getOrDefault("detalle", "aviso original"), null);
        return db.queryForMap("SELECT estado, destinatario, detalle FROM envios_correo WHERE id_envio = (SELECT MAX(id_envio) FROM envios_correo)");
    }

    @Transactional
    public void crearNotificacion(String control, String tipo, String asunto, String mensaje, String key, Long citaId) {
        requireStudent(control);
        db.update("""
                INSERT INTO notificaciones (numero_control, id_cita, tipo, asunto, mensaje, clave_evento, leida, creado)
                VALUES (?, ?, ?, ?, ?, ?, FALSE, CURRENT_TIMESTAMP)
                ON CONFLICT (clave_evento) DO NOTHING
                """, control, citaId, tipo, asunto, mensaje, key);
    }

    @Scheduled(fixedDelayString = "${app.reminders.delay-ms:60000}", initialDelay = 15000)
    @Transactional
    public void recordatorios() {
        var citas = db.queryForList("""
                SELECT c.id_cita, c.numero_control, c.fecha_hora_inicio,
                       concat_ws(' ', a.nombre, a.apellido_paterno, a.apellido_materno) AS nombre_completo
                  FROM citas_reinscripcion c
                  JOIN alumnos a ON a.numero_control = c.numero_control
                 WHERE c.estatus IN ('PROGRAMADA', 'REPROGRAMADA')
                   AND c.fecha_hora_inicio > CURRENT_TIMESTAMP
                   AND c.fecha_hora_inicio <= CURRENT_TIMESTAMP + INTERVAL '24 hours'
                """);
        for (var c : citas) {
            Object id = c.get("id_cita");
            String key = "RECORDATORIO:" + id;
            String msg = "Recordatorio: cita de reinscripcion el " + c.get("fecha_hora_inicio")
                    + ". Lugar: Servicios Escolares.";
            db.update("""
                    INSERT INTO notificaciones (numero_control, id_cita, tipo, asunto, mensaje, clave_evento, leida, creado)
                    VALUES (?, ?, 'RECORDATORIO', 'Recordatorio de cita', ?, ?, FALSE, CURRENT_TIMESTAMP)
                    ON CONFLICT (clave_evento) DO NOTHING
                    """, c.get("numero_control"), id, msg, key);
            enviarAvisoCorreo(String.valueOf(c.get("numero_control")), "Recordatorio de cita escolar", msg, null);
        }
    }

    private void enviarAvisoCorreo(String control, String asunto, String texto, Long comprobanteId) {
        String destino = correoAlumno(control);
        String estado;
        String detalle = null;
        LocalDateTime enviado = null;
        JavaMailSender sender = mailProvider.getIfAvailable();
        if (smtpHost == null || smtpHost.isBlank() || sender == null) {
            estado = "NO_CONFIGURADO";
            detalle = "SMTP no configurado. No se envio el correo.";
        } else {
            try {
                var m = sender.createMimeMessage();
                var h = new MimeMessageHelper(m, true, "UTF-8");
                h.setFrom(from);
                h.setTo(destino);
                h.setSubject(asunto);
                h.setText("Hola " + nombreAlumno(control) + ",\n\n" + texto
                        + "\n\nServicios Escolares - Instituto Tecnologico de Toluca", false);
                sender.send(m);
                estado = "ENVIADO";
                enviado = LocalDateTime.now();
            } catch (Exception ex) {
                estado = "ERROR";
                String e = ex.getMessage() == null ? "Error SMTP" : ex.getMessage();
                detalle = e.substring(0, Math.min(900, e.length()));
            }
        }
        db.update("""
                INSERT INTO envios_correo (id_comprobante, numero_control, destinatario, asunto, estado, detalle, creado, enviado_en)
                VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
                """, comprobanteId, control, destino, asunto, estado, detalle, enviado);
    }

    public long comprobanteHorario(String username) {
        String control = controlDe(username);
        var filas = db.queryForList(
                "SELECT id_comprobante FROM comprobantes WHERE numero_control = ? AND tipo = 'HORARIO' ORDER BY emitido DESC LIMIT 1",
                control);
        if (!filas.isEmpty()) {
            return ((Number) filas.getFirst().get("id_comprobante")).longValue();
        }
        db.update("""
                INSERT INTO comprobantes (folio, tipo, numero_control, referencia_origen)
                VALUES (?, 'HORARIO', ?, ?)
                """, folio("HOR"), control, "HORARIO:PORTAL");
        return db.queryForObject(
                "SELECT id_comprobante FROM comprobantes WHERE numero_control = ? AND tipo = 'HORARIO' ORDER BY emitido DESC LIMIT 1",
                Long.class, control);
    }

    private String controlDe(String username) {
        var filas = db.queryForList(
                "SELECT numero_control FROM usuarios WHERE username = ? AND rol = 'ALUMNO' AND activo = TRUE",
                username);
        if (filas.isEmpty() || filas.getFirst().get("numero_control") == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Perfil de alumno no encontrado");
        }
        return String.valueOf(filas.getFirst().get("numero_control"));
    }

    private String nombreAlumno(String control) {
        var filas = db.queryForList(
                "SELECT concat_ws(' ', nombre, apellido_paterno, apellido_materno) AS nombre FROM alumnos WHERE numero_control = ?",
                control);
        return filas.isEmpty() ? control : String.valueOf(filas.getFirst().get("nombre"));
    }

    private String correoAlumno(String control) {
        var filas = db.queryForList("SELECT correo_institucional FROM alumnos WHERE numero_control = ?", control);
        if (filas.isEmpty() || filas.getFirst().get("correo_institucional") == null) {
            return control + "@toluca.tecnm.mx";
        }
        return String.valueOf(filas.getFirst().get("correo_institucional"));
    }

    private List<Map<String, Object>> lowerRows(List<Map<String, Object>> rows) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (Map<String, Object> row : rows) {
            Map<String, Object> m = new LinkedHashMap<>();
            row.forEach((k, v) -> m.put(k.toLowerCase(Locale.ROOT), v));
            out.add(m);
        }
        return out;
    }

    private void requireStudent(String c) {
        if (db.queryForObject("SELECT COUNT(*) FROM alumnos WHERE numero_control = ? AND estatus_academico <> 'BAJA'",
                Integer.class, c) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Estudiante no encontrado o inactivo");
        }
    }

    private String req(Map<String, Object> m, String k) {
        Object v = m.get(k);
        if (v == null || v.toString().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Falta el campo " + k);
        }
        return v.toString().trim();
    }

    private Long primerLong(Object v) {
        if (v == null) {
            return null;
        }
        try {
            return Long.parseLong(v.toString().trim());
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private String folio(String prefijo) {
        return prefijo + "-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase(Locale.ROOT);
    }
}
