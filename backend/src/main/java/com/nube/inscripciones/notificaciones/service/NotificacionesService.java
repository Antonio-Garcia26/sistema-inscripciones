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
import java.util.*;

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
        var rows = db.queryForList("SELECT c.username,c.rol,c.numero_control,e.nombre_completo,e.correo_institucional,e.carrera,e.semestre,e.estatus_academico FROM e8_credenciales c LEFT JOIN e8_estudiantes e ON e.numero_control=c.numero_control WHERE c.username=?", username);
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Perfil no encontrado");
        return rows.get(0);
    }

    public List> estudiantes() {
        return lowerRows(db.queryForList("SELECT numero_control,nombre_completo,correo_institucional,carrera,semestre,estatus_academico,activo FROM e8_estudiantes ORDER BY nombre_completo"));
    }

    public List> citas(String control) {
        String sql = "SELECT c.id,c.id_origen,c.numero_control,e.nombre_completo,e.correo_institucional,c.descripcion,c.lugar,c.fecha_hora,c.estado,c.recordatorio_creado FROM e8_citas c JOIN e8_estudiantes e ON e.numero_control=c.numero_control";
        return control == null
                ? lowerRows(db.queryForList(sql + " ORDER BY c.fecha_hora"))
                : lowerRows(db.queryForList(sql + " WHERE c.numero_control=? ORDER BY c.fecha_hora", control));
    }

    public List> notificaciones(String control) {
        return lowerRows(db.queryForList("SELECT id,numero_control,cita_id,tipo,asunto,mensaje,leida,creado FROM e8_notificaciones WHERE numero_control=? ORDER BY creado DESC", control));
    }

    public List> comprobantes(String control) {
        return lowerRows(db.queryForList("SELECT id,folio,tipo,numero_control,referencia_origen,emitido FROM e8_comprobantes WHERE numero_control=? ORDER BY emitido DESC", control));
    }

    public List> comprobantesAdmin() {
        return lowerRows(db.queryForList("SELECT c.id,c.folio,c.tipo,c.numero_control,e.nombre_completo,e.correo_institucional,c.referencia_origen,c.emitido FROM e8_comprobantes c JOIN e8_estudiantes e ON e.numero_control=c.numero_control ORDER BY c.emitido DESC"));
    }

    public List> envios() {
        return lowerRows(db.queryForList("SELECT id,comprobante_id,numero_control,destinatario,asunto,estado,detalle,creado,enviado_en FROM e8_envios_correo ORDER BY creado DESC"));
    }

    public List> adminNotificaciones() {
        return lowerRows(db.queryForList("SELECT n.id,n.numero_control,e.nombre_completo,e.correo_institucional,n.cita_id,n.tipo,n.asunto,n.mensaje,n.leida,n.creado FROM e8_notificaciones n JOIN e8_estudiantes e ON e.numero_control=n.numero_control ORDER BY n.creado DESC"));
    }

    public Map<String, Object> resumen() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("estudiantes", db.queryForObject("SELECT COUNT(*) FROM e8_estudiantes WHERE activo=TRUE", Integer.class));
        m.put("citas", db.queryForObject("SELECT COUNT(*) FROM e8_citas", Integer.class));
        m.put("notificaciones", db.queryForObject("SELECT COUNT(*) FROM e8_notificaciones", Integer.class));
        m.put("comprobantes", db.queryForObject("SELECT COUNT(*) FROM e8_comprobantes", Integer.class));
        m.put("correosEnviados", db.queryForObject("SELECT COUNT(*) FROM e8_envios_correo WHERE estado='ENVIADO'", Integer.class));
        m.put("smtpConfigurado", smtpHost != null && !smtpHost.isBlank());
        return m;
    }

    @Transactional
    public void marcarLeida(long id, String control) {
        int n = db.update("UPDATE e8_notificaciones SET leida=TRUE WHERE id=? AND numero_control=?", id, control);
        if (n == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Notificación no encontrada");
    }

    @Transactional
    public Map<String, Object> recibirCita(Map<String, Object> r) {
        String origin = req(r, "idOrigen"), control = req(r, "numeroControl"), desc = req(r, "descripcion"), lugar = req(r, "lugar");
        LocalDateTime fecha = LocalDateTime.parse(req(r, "fechaHora"));
        requireStudent(control);
        if (db.queryForObject("SELECT COUNT(*) FROM e8_citas WHERE id_origen=?", Integer.class, origin) == 0) {
            db.update("INSERT INTO e8_citas(id_origen,numero_control,descripcion,lugar,fecha_hora,estado,recordatorio_creado) VALUES(?,?,?,?,?,'PROGRAMADA',FALSE)", origin, control, desc, lugar, fecha);
        }
        return db.queryForMap("SELECT id,id_origen,numero_control,descripcion,lugar,fecha_hora,estado FROM e8_citas WHERE id_origen=?", origin);
    }

    @Transactional
    public Map<String, Object> recibirReprogramacion(Map<String, Object> r) {
        String event = req(r, "idEvento"), origin = req(r, "idOrigenCita"), control = req(r, "numeroControl"), nueva = req(r, "fechaHoraNueva"), anterior = req(r, "fechaHoraAnterior");
        requireStudent(control);
        var cita = db.queryForList("SELECT id FROM e8_citas WHERE id_origen=? AND numero_control=?", origin, control);
        if (cita.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró la cita de origen del equipo 6");
        long citaId = ((Number) cita.get(0).get("id")).longValue();
        db.update("UPDATE e8_citas SET fecha_hora=?,estado='REPROGRAMADA',recordatorio_creado=FALSE WHERE id=?", LocalDateTime.parse(nueva), citaId);
        String msg = "Tu cita fue reprogramada. Fecha anterior: " + anterior + ". Nueva fecha: " + nueva + ".";
        String eventKey = "REPROGRAMACION:" + event;
        if (db.queryForObject("SELECT COUNT(*) FROM e8_notificaciones WHERE clave_evento=?", Integer.class, eventKey) == 0) {
            db.update("INSERT INTO e8_notificaciones(numero_control,cita_id,tipo,asunto,mensaje,clave_evento,leida,creado) VALUES(?,?,'REPROGRAMACION','Aviso de reprogramación',?,?,FALSE,CURRENT_TIMESTAMP)", control, citaId, msg, eventKey);
            enviarAvisoCorreo(control, "Aviso de reprogramacion de cita", msg, null);
        }
        return Map.of("registrada", true, "citaId", citaId);
    }

    @Transactional
    public Map<String, Object> recibirPago(Map<String, Object> r) {
        String ref = req(r, "referenciaOrigen"), control = req(r, "numeroControl"), concepto = req(r, "concepto"), fuente = req(r, "fuente");
        BigDecimal importe = new BigDecimal(r.get("importe").toString());
        LocalDateTime fecha = LocalDateTime.parse(req(r, "fechaConfirmacion"));
        requireStudent(control);
        if (importe.signum() <= 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El importe debe ser positivo");
        if (db.queryForObject("SELECT COUNT(*) FROM e8_pagos_confirmados WHERE referencia_origen=?", Integer.class, ref) == 0) {
            db.update("INSERT INTO e8_pagos_confirmados(referencia_origen,numero_control,concepto,importe,fecha_confirmacion,fuente) VALUES(?,?,?,?,?,?)", ref, control, concepto, importe, fecha, fuente);
        }
        boolean comprobanteNuevo = db.queryForObject("SELECT COUNT(*) FROM e8_comprobantes WHERE tipo='PAGO' AND referencia_origen=?", Integer.class, ref) == 0;
        if (comprobanteNuevo) {
            String folio = "PAGO-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase(Locale.ROOT);
            db.update("INSERT INTO e8_comprobantes(folio,tipo,numero_control,referencia_origen,emitido) VALUES(?, 'PAGO',?,?,CURRENT_TIMESTAMP)", folio, control, ref);
        }
        var comprobante = db.queryForMap("SELECT id,folio,tipo,numero_control,referencia_origen,emitido FROM e8_comprobantes WHERE tipo='PAGO' AND referencia_origen=?", ref);
        if (comprobanteNuevo) enviarComprobante(((Number) comprobante.get("id")).longValue(), null, true);
        return comprobante;
    }

    @Transactional
    public Map<String, Object> recibirHorario(Map<String, Object> r) {
        String id = req(r, "idOrigen"), control = req(r, "numeroControl");
        requireStudent(control);
        if (db.queryForObject("SELECT COUNT(*) FROM e8_horario_detalle WHERE id_origen=?", Integer.class, id) == 0) {
            db.update("INSERT INTO e8_horario_detalle(id_origen,numero_control,periodo,materia,grupo,dia_semana,hora_inicio,hora_fin,aula,docente) VALUES(?,?,?,?,?,?,?,?,?,?)", id, control, req(r, "periodo"), req(r, "materia"), req(r, "grupo"), req(r, "diaSemana"), req(r, "horaInicio"), req(r, "horaFin"), req(r, "aula"), r.getOrDefault("docente", "").toString());
        }
        if (db.queryForObject("SELECT COUNT(*) FROM e8_comprobantes WHERE tipo='HORARIO' AND referencia_origen=?", Integer.class, "HORARIO:" + id) == 0) {
            String folio = "E8-HOR-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase(Locale.ROOT);
            db.update("INSERT INTO e8_comprobantes(folio,tipo,numero_control,referencia_origen,emitido) VALUES(?, 'HORARIO',?,?,CURRENT_TIMESTAMP)", folio, control, "HORARIO:" + id);
        }
        return db.queryForMap("SELECT id,folio,tipo,numero_control,referencia_origen,emitido FROM e8_comprobantes WHERE tipo='HORARIO' AND referencia_origen=?", "HORARIO:" + id);
    }

    public byte[] pdf(long id, String control, boolean admin) {
        var rows = admin ? db.queryForList("SELECT * FROM e8_comprobantes WHERE id=?", id) : db.queryForList("SELECT * FROM e8_comprobantes WHERE id=? AND numero_control=?", id, control);
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Comprobante no encontrado");
        Map<String, Object> c = rows.get(0);
        String tipo = c.get("tipo").toString(), ctrl = c.get("numero_control").toString();
        var alumno = db.queryForMap("SELECT * FROM e8_estudiantes WHERE numero_control=?", ctrl);
        if ("PAGO".equals(tipo)) {
            var p = db.queryForMap("SELECT * FROM e8_pagos_confirmados WHERE referencia_origen=?", c.get("referencia_origen"));
            return makePdf("RECIBO DE PAGO ESCOLAR", List.of("Folio: " + c.get("folio"), "Estudiante: " + alumno.get("nombre_completo"), "Número de control: " + ctrl, "Concepto: " + p.get("concepto"), "Importe: $" + p.get("importe") + " MXN", "Referencia confirmada: " + p.get("referencia_origen"), "Fecha de confirmación: " + p.get("fecha_confirmacion"), "Fuente: " + p.get("fuente")));
        }
        var horario = db.queryForList("SELECT * FROM e8_horario_detalle WHERE numero_control=? ORDER BY periodo,dia_semana,hora_inicio", ctrl);
        if (horario.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT, "Todavía no hay horarios recibidos del equipo académico");
        List<String> lines = new ArrayList<>(List.of("Folio: " + c.get("folio"), "Estudiante: " + alumno.get("nombre_completo"), "Número de control: " + ctrl));
        for (var h : horario) lines.add(h.get("periodo") + " | " + h.get("materia") + " | Grupo " + h.get("grupo") + " | " + h.get("dia_semana") + " " + h.get("hora_inicio") + "-" + h.get("hora_fin") + " | Aula " + h.get("aula"));
        return makePdf("COMPROBANTE DE HORARIO", lines);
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
                    if (y < 70) break;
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

    private void text(PDPageContentStream s, PDType1Font f, int size, float x, float y, String value) throws Exception {
        s.beginText();
        s.setFont(f, size);
        s.newLineAtOffset(x, y);
        s.showText(ascii(value));
        s.endText();
    }

    private String ascii(String s) {
        return Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "").replaceAll("[^\\x20-\\x7E]", "?");
    }

    @Transactional
    public Map<String, Object> enviarComprobante(long id, String control, boolean admin) {
        var rows = admin ? db.queryForList("SELECT * FROM e8_comprobantes WHERE id=?", id) : db.queryForList("SELECT * FROM e8_comprobantes WHERE id=? AND numero_control=?", id, control);
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Comprobante no encontrado");
        var c = rows.get(0);
        String ctrl = c.get("numero_control").toString();
        var alumno = db.queryForMap("SELECT * FROM e8_estudiantes WHERE numero_control=?", ctrl);
        String destino = alumno.get("correo_institucional").toString();
        String asunto = "Comprobante escolar " + c.get("folio");
        JavaMailSender sender = mailProvider.getIfAvailable();
        String estado, detalle = null;
        LocalDateTime sent = null;
        if (smtpHost == null || smtpHost.isBlank() || sender == null) {
            estado = "NO_CONFIGURADO";
            detalle = "SMTP no configurado. El correo no fue enviado.";
        } else try {
            var message = sender.createMimeMessage();
            var helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(from);
            helper.setTo(destino);
            helper.setSubject(asunto);
            helper.setText("Hola " + alumno.get("nombre_completo") + ", adjuntamos tu comprobante escolar. Folio: " + c.get("folio"), false);
            helper.addAttachment(c.get("folio") + ".pdf", new ByteArrayResource(pdf(id, ctrl, false)));
            sender.send(message);
            estado = "ENVIADO";
            sent = LocalDateTime.now();
        } catch (Exception ex) {
            estado = "ERROR";
            detalle = ex.getMessage() == null ? "Error SMTP" : ex.getMessage().substring(0, Math.min(900, ex.getMessage().length()));
        }
        db.update("INSERT INTO e8_envios_correo(comprobante_id,numero_control,destinatario,asunto,estado,detalle,creado,enviado_en) VALUES(?,?,?,?,?,?,CURRENT_TIMESTAMP,?)", id, ctrl, destino, asunto, estado, detalle, sent);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("estado", estado);
        result.put("destinatario", destino);
        result.put("detalle", detalle);
        return result;
    }

    @Transactional
    public Map<String, Object> reintentarEnvio(long envioId) {
        var rows = db.queryForList("SELECT * FROM e8_envios_correo WHERE id=?", envioId);
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Intento de correo no encontrado");
        var e = rows.get(0);
        String control = e.get("numero_control").toString();
        Object comp = e.get("comprobante_id");
        if (comp != null) return enviarComprobante(((Number) comp).longValue(), null, true);
        enviarAvisoCorreo(control, e.get("asunto").toString(), "Reenvio solicitado por administracion: " + e.getOrDefault("detalle", "aviso original"), null);
        return db.queryForMap("SELECT estado,destinatario,detalle FROM e8_envios_correo WHERE id=(SELECT MAX(id) FROM e8_envios_correo)");
    }

    @Transactional
    public void crearNotificacion(String control, String tipo, String asunto, String mensaje, String key) {
        requireStudent(control);
        db.update("INSERT INTO e8_notificaciones(numero_control,tipo,asunto,mensaje,clave_evento,leida,creado) VALUES(?,?,?,?,?,FALSE,CURRENT_TIMESTAMP) ON CONFLICT (clave_evento) DO NOTHING", control, tipo, asunto, mensaje, key);
    }

    @Scheduled(fixedDelayString = "${app.reminders.delay-ms:60000}", initialDelay = 15000)
    @Transactional
    public void recordatorios() {
        var citas = db.queryForList("SELECT c.id,c.id_origen,c.numero_control,c.descripcion,c.lugar,c.fecha_hora,e.nombre_completo,e.correo_institucional FROM e8_citas c JOIN e8_estudiantes e ON e.numero_control=c.numero_control WHERE c.recordatorio_creado=FALSE AND c.estado IN ('PROGRAMADA','REPROGRAMADA') AND c.fecha_hora>? AND c.fecha_hora<=?", LocalDateTime.now(), LocalDateTime.now().plusHours(24));
        for (var c : citas) {
            String key = "RECORDATORIO:" + c.get("id_origen");
            String msg = "Recordatorio: " + c.get("descripcion") + ". Fecha: " + c.get("fecha_hora") + ". Lugar: " + c.get("lugar");
            db.update("INSERT INTO e8_notificaciones(numero_control,cita_id,tipo,asunto,mensaje,clave_evento,leida,creado) VALUES(?,?,'RECORDATORIO','Recordatorio de cita',?,?,FALSE,CURRENT_TIMESTAMP) ON CONFLICT (clave_evento) DO NOTHING", c.get("numero_control"), c.get("id"), msg, key);
            enviarAvisoCorreo(c.get("numero_control").toString(), "Recordatorio de cita escolar", msg, null);
            db.update("UPDATE e8_citas SET recordatorio_creado=TRUE WHERE id=?", c.get("id"));
        }
    }

    private void enviarAvisoCorreo(String control, String asunto, String texto, Long comprobanteId) {
        var alumno = db.queryForMap("SELECT nombre_completo,correo_institucional FROM e8_estudiantes WHERE numero_control=?", control);
        String destino = alumno.get("correo_institucional").toString(), estado, detalle = null;
        LocalDateTime enviado = null;
        JavaMailSender sender = mailProvider.getIfAvailable();
        if (smtpHost == null || smtpHost.isBlank() || sender == null) {
            estado = "NO_CONFIGURADO";
            detalle = "SMTP no configurado. No se envio el correo.";
        } else try {
            var m = sender.createMimeMessage();
            var h = new MimeMessageHelper(m, true, "UTF-8");
            h.setFrom(from);
            h.setTo(destino);
            h.setSubject(asunto);
            h.setText("Hola " + alumno.get("nombre_completo") + ",\n\n" + texto + "\n\nServicios Escolares - Instituto Tecnologico de Toluca", false);
            sender.send(m);
            estado = "ENVIADO";
            enviado = LocalDateTime.now();
        } catch (Exception ex) {
            estado = "ERROR";
            String e = ex.getMessage() == null ? "Error SMTP" : ex.getMessage();
            detalle = e.substring(0, Math.min(900, e.length()));
        }
        db.update("INSERT INTO e8_envios_correo(comprobante_id,numero_control,destinatario,asunto,estado,detalle,creado,enviado_en) VALUES(?,?,?,?,?,?,CURRENT_TIMESTAMP,?)", comprobanteId, control, destino, asunto, estado, detalle, enviado);
    }

    private List> lowerRows(List> rows) {
        List> out = new ArrayList<>();
        for (Map<String, Object> row : rows) {
            Map<String, Object> m = new LinkedHashMap<>();
            row.forEach((k, v) -> m.put(k.toLowerCase(Locale.ROOT), v));
            out.add(m);
        }
        return out;
    }

    private void requireStudent(String c) {
        if (db.queryForObject("SELECT COUNT(*) FROM e8_estudiantes WHERE numero_control=? AND activo=TRUE", Integer.class, c) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Estudiante no encontrado o inactivo");
        }
    }

    private String req(Map<String, Object> m, String k) {
        Object v = m.get(k);
        if (v == null || v.toString().isBlank()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Falta el campo " + k);
        return v.toString().trim();
    }
}