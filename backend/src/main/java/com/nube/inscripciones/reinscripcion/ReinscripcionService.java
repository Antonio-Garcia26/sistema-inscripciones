package com.nube.inscripciones.reinscripcion;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ReinscripcionService {

    private static final String DISPONIBLES = """
        g.cupo - (SELECT count(*) FROM reinscripcion.seleccion s
                  JOIN reinscripcion.cita c ON c.id = s.cita_id
                  WHERE s.grupo_id = g.id
                    AND (c.finalizada_en IS NOT NULL OR c.inicio + interval '20 minutes' > :ahora))
        """;

    private final JdbcClient db;

    public ReinscripcionService(JdbcClient db) {
        this.db = db;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Carga consultar(String alumno, String periodo) {
        return carga(cita(alumno, periodo));
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Carga reiniciarDemo(String alumno, String periodo) {
        Cita cita = cita(alumno, periodo);
        db.sql("DELETE FROM reinscripcion.seleccion WHERE cita_id = :cita")
            .param("cita", cita.id()).update();
        db.sql("UPDATE reinscripcion.cita SET inicio = clock_timestamp(), finalizada_en = NULL WHERE id = :cita")
            .param("cita", cita.id()).update();
        return carga(cita(alumno, periodo));
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Carga agregar(String alumno, String periodo, long grupoId) {
        Cita cita = cita(alumno, periodo);
        exigirAbierta(cita, ahora());
        if (seleccionado(cita.id(), grupoId)) {
            return carga(cita);
        }

        Grupo grupo = db.sql("""
            SELECT g.id, g.materia_id, m.creditos
            FROM reinscripcion.grupo g JOIN reinscripcion.materia m ON m.id = g.materia_id
            WHERE g.id = :grupo AND g.periodo = :periodo
            FOR UPDATE OF g
            """).param("grupo", grupoId).param("periodo", periodo)
            .query(Grupo.class).optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Grupo inexistente en el periodo"));

        // Consultar la ocupación después del bloqueo permite ver lo que confirmó la transacción anterior.
        Instant ahora = ahora();
        exigirAbierta(cita, ahora);
        validarMateria(cita, grupo.materiaId(), grupoId);
        if ((long) creditos(cita.id()) + grupo.creditos() > cita.creditosMax()) {
            throw conflicto("La selección excede el máximo de créditos");
        }

        long disponibles = db.sql("SELECT " + DISPONIBLES + " FROM reinscripcion.grupo g WHERE g.id = :grupo")
            .param("ahora", java.sql.Timestamp.from(ahora)).param("grupo", grupoId).query(Long.class).single();
        if (disponibles <= 0) {
            throw conflicto("El grupo ya no tiene cupo");
        }
        db.sql("INSERT INTO reinscripcion.seleccion (cita_id, grupo_id) VALUES (:cita, :grupo)")
            .param("cita", cita.id()).param("grupo", grupoId).update();
        return carga(cita);
    }

    /**
     * Inscribe al alumno en todos los grupos del bloque y finaliza su carga en un solo paso.
     * Cada grupo pasa por las mismas reglas que agregar(); si alguno falla no se guarda nada.
     */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Carga inscribirBloque(String alumno, String periodo, long bloqueId) {
        Cita cita = cita(alumno, periodo);
        exigirAbierta(cita, ahora());
        String carrera = db.sql("""
            SELECT c.siglas FROM alumnos a
            JOIN carreras c ON c.id_carrera = a.id_carrera
            WHERE a.numero_control = :alumno
            """).param("alumno", cita.alumno()).query(String.class).optional().orElse(null);

        String clave = db.sql("""
            SELECT clave FROM reinscripcion.bloque
            WHERE id = :bloque AND periodo = :periodo
              AND (:semestre = 0 OR semestre IS NULL OR semestre = :semestre)
              AND (:carrera IS NULL OR carrera IS NULL OR carrera = :carrera)
            """).param("bloque", bloqueId).param("periodo", periodo)
                .param("semestre", cita.semestre()).param("carrera", carrera)
            .query(String.class).optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bloque inexistente para tu semestre o carrera"));
        // Orden fijo por id para que dos inscripciones simultáneas bloqueen los grupos en el mismo orden.
        List<Long> grupos = db.sql("SELECT grupo_id FROM reinscripcion.bloque_grupo WHERE bloque_id = :bloque ORDER BY grupo_id")
            .param("bloque", bloqueId).query(Long.class).list();
        if (grupos.isEmpty()) {
            throw conflicto("El bloque " + clave + " no tiene grupos");
        }
        db.sql("DELETE FROM reinscripcion.seleccion WHERE cita_id = :cita").param("cita", cita.id()).update();
        try {
            for (long grupo : grupos) {
                agregar(alumno, periodo, grupo);
            }
            return finalizar(alumno, periodo);
        } catch (ResponseStatusException error) {
            throw new ResponseStatusException(error.getStatusCode(),
                "No se pudo inscribir el bloque " + clave + ": " + error.getReason());
        }
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Carga quitar(String alumno, String periodo, long grupoId) {
        Cita cita = cita(alumno, periodo);
        exigirAbierta(cita, ahora());
        if (seleccionado(cita.id(), grupoId)) {
            db.sql("SELECT id FROM reinscripcion.grupo WHERE id = :grupo FOR UPDATE")
                .param("grupo", grupoId).query(Long.class).single();
            exigirAbierta(cita, ahora());
            db.sql("DELETE FROM reinscripcion.seleccion WHERE cita_id = :cita AND grupo_id = :grupo")
                .param("cita", cita.id()).param("grupo", grupoId).update();
        }
        return carga(cita);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Carga finalizar(String alumno, String periodo) {
        Cita cita = cita(alumno, periodo);
        if (cita.finalizadaEn() != null) {
            return carga(cita);
        }
        exigirAbierta(cita, ahora());
        // Serializar el paso de reserva temporal a definitiva con las operaciones de cada grupo.
        db.sql("""
            SELECT g.id FROM reinscripcion.grupo g
            JOIN reinscripcion.seleccion s ON s.grupo_id = g.id
            WHERE s.cita_id = :cita ORDER BY g.id FOR UPDATE OF g
            """).param("cita", cita.id()).query(Long.class).list();
        int creditos = creditos(cita.id());
        if (creditos < cita.creditosMin() || creditos > cita.creditosMax()) {
            throw conflicto("La carga debe quedar dentro del rango de créditos de la cita");
        }
        boolean materiasNoValidas = db.sql("""
            SELECT EXISTS (
                SELECT 1 FROM reinscripcion.seleccion s JOIN reinscripcion.grupo g ON g.id = s.grupo_id
                JOIN reinscripcion.historial h ON h.materia_id = g.materia_id AND h.alumno = :alumno
                WHERE s.cita_id = :cita AND (h.aprobada OR h.intentos >= h.intentos_max)
            )
            """).param("alumno", alumno).param("cita", cita.id()).query(Boolean.class).single();
        if (materiasNoValidas) {
            throw conflicto("La carga contiene una materia aprobada o que agotó sus intentos");
        }
        Instant ahora = ahora();
        exigirAbierta(cita, ahora);
        db.sql("UPDATE reinscripcion.cita SET finalizada_en = :ahora WHERE id = :cita")
            .param("ahora", java.sql.Timestamp.from(ahora)).param("cita", cita.id()).update();
        return carga(cita(alumno, periodo));
    }

    private Cita cita(String alumno, String periodo) {
        return db.sql("""
            SELECT id, alumno, periodo, inicio, creditos_min, creditos_max, finalizada_en, coalesce(semestre, 0) AS semestre
            FROM reinscripcion.cita WHERE alumno = :alumno AND periodo = :periodo FOR UPDATE
            """).param("alumno", alumno).param("periodo", periodo).query((rs, row) -> {
                var finalizada = rs.getTimestamp("finalizada_en");
                return new Cita(rs.getLong("id"), rs.getString("alumno"), rs.getString("periodo"),
                    rs.getTimestamp("inicio").toInstant(), rs.getInt("creditos_min"),
                    rs.getInt("creditos_max"), finalizada == null ? null : finalizada.toInstant(), rs.getInt("semestre"));
            }).optional().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No tienes cita en este periodo"));
    }

    private void validarMateria(Cita cita, long materiaId, long grupoId) {
        boolean repetida = db.sql("""
            SELECT EXISTS (
                SELECT 1 FROM reinscripcion.seleccion s JOIN reinscripcion.grupo g ON g.id = s.grupo_id
                WHERE s.cita_id = :cita AND g.materia_id = :materia
            )
            """).param("cita", cita.id()).param("materia", materiaId).query(Boolean.class).single();
        if (repetida) {
            throw conflicto("Ya elegiste un grupo de esta materia");
        }
        db.sql("""
            SELECT m.nombre FROM reinscripcion.seleccion s
            JOIN reinscripcion.horario h ON h.grupo_id = s.grupo_id
            JOIN reinscripcion.horario n ON n.grupo_id = :grupo AND n.dia = h.dia
                AND n.hora_inicio < h.hora_fin AND h.hora_inicio < n.hora_fin
            JOIN reinscripcion.grupo g ON g.id = s.grupo_id
            JOIN reinscripcion.materia m ON m.id = g.materia_id
            WHERE s.cita_id = :cita
            ORDER BY m.nombre LIMIT 1
            """).param("cita", cita.id()).param("grupo", grupoId).query(String.class).optional()
            .ifPresent(materia -> { throw conflicto("El horario se cruza con " + materia); });
        boolean noPermitida = db.sql("""
            SELECT EXISTS (
                SELECT 1 FROM reinscripcion.historial
                WHERE alumno = :alumno AND materia_id = :materia AND (aprobada OR intentos >= intentos_max)
            )
            """).param("alumno", cita.alumno()).param("materia", materiaId).query(Boolean.class).single();
        if (noPermitida) {
            throw conflicto("La materia ya está aprobada o agotó sus intentos");
        }
    }

    private boolean seleccionado(long citaId, long grupoId) {
        return db.sql("""
            SELECT EXISTS (SELECT 1 FROM reinscripcion.seleccion WHERE cita_id = :cita AND grupo_id = :grupo)
            """).param("cita", citaId).param("grupo", grupoId).query(Boolean.class).single();
    }

    private int creditos(long citaId) {
        return db.sql("""
            SELECT coalesce(sum(m.creditos), 0) FROM reinscripcion.seleccion s
            JOIN reinscripcion.grupo g ON g.id = s.grupo_id
            JOIN reinscripcion.materia m ON m.id = g.materia_id WHERE s.cita_id = :cita
            """).param("cita", citaId).query(Integer.class).single();
    }

    private Instant ahora() {
        return db.sql("SELECT clock_timestamp()").query((rs, row) -> rs.getTimestamp(1).toInstant()).single();
    }

    private void exigirAbierta(Cita cita, Instant ahora) {
        switch (cita.estado(ahora)) {
            case "PENDIENTE" -> throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tu turno de reinscripción aún no empieza");
            case "VENCIDA" -> throw new ResponseStatusException(HttpStatus.GONE, "Tu turno de reinscripción ha finalizado. Acude a Servicios Escolares");
            case "FINALIZADA" -> throw conflicto("La carga ya fue finalizada");
            default -> { }
        }
        boolean tieneAdeudo = db.sql("""
            SELECT EXISTS (
                SELECT 1 FROM adeudos WHERE numero_control = :alumno AND NOT pagado
            )
            """).param("alumno", cita.alumno()).query(Boolean.class).single();
        if (tieneAdeudo) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tu reinscripción está bloqueada por adeudos pendientes en Recursos Financieros");
        }
    }

    private Carga carga(Cita cita) {
        Instant ahora = ahora();
        String estado = cita.estado(ahora);
        String carrera = db.sql("""
            SELECT c.siglas FROM alumnos a
            JOIN carreras c ON c.id_carrera = a.id_carrera
            WHERE a.numero_control = :alumno
            """).param("alumno", cita.alumno()).query(String.class).optional().orElse(null);

        var filas = db.sql("""
            SELECT g.id, g.clave, m.nombre AS materia, m.creditos, s.cita_id IS NOT NULL AS seleccionado,
            """ + DISPONIBLES + """
             AS disponibles FROM reinscripcion.grupo g
             JOIN reinscripcion.materia m ON m.id = g.materia_id
             LEFT JOIN reinscripcion.seleccion s ON s.grupo_id = g.id AND s.cita_id = :cita
             WHERE g.periodo = :periodo AND (s.cita_id IS NOT NULL OR (:abierta AND (:semestre = 0
                OR NOT EXISTS (SELECT 1 FROM reinscripcion.bloque_grupo bg WHERE bg.grupo_id = g.id)
                OR EXISTS (SELECT 1 FROM reinscripcion.bloque_grupo bg JOIN reinscripcion.bloque b ON b.id = bg.bloque_id
                           WHERE bg.grupo_id = g.id
                             AND (b.semestre IS NULL OR b.semestre = :semestre)
                             AND (:carrera IS NULL OR b.carrera IS NULL OR b.carrera = :carrera)))))
             ORDER BY m.nombre, g.clave
            """).param("ahora", java.sql.Timestamp.from(ahora)).param("cita", cita.id()).param("semestre", cita.semestre())
            .param("carrera", carrera)
            .param("periodo", cita.periodo()).param("abierta", estado.equals("ABIERTA")).query(Fila.class).list();
        Map<Long, List<Sesion>> horarios = new HashMap<>();
        db.sql("""
            SELECT h.grupo_id, h.dia, to_char(h.hora_inicio, 'HH24:MI') AS inicio,
                   to_char(h.hora_fin, 'HH24:MI') AS fin, h.aula
            FROM reinscripcion.horario h JOIN reinscripcion.grupo g ON g.id = h.grupo_id
            WHERE g.periodo = :periodo ORDER BY h.grupo_id, h.dia
            """).param("periodo", cita.periodo()).query((rs, row) -> {
                horarios.computeIfAbsent(rs.getLong("grupo_id"), id -> new ArrayList<>())
                    .add(new Sesion(rs.getInt("dia"), rs.getString("inicio"), rs.getString("fin"), rs.getString("aula")));
                return null;
            }).list();
        var grupos = filas.stream().map(f -> new Opcion(f.id(), f.clave(), f.materia(), f.creditos(),
            f.seleccionado(), f.disponibles(), horarios.getOrDefault(f.id(), List.of()))).toList();
        Map<Long, BloqueOpcion> bloques = new LinkedHashMap<>();
        db.sql("""
            SELECT b.id, b.clave, b.nombre, bg.grupo_id FROM reinscripcion.bloque b
            LEFT JOIN reinscripcion.bloque_grupo bg ON bg.bloque_id = b.id
            WHERE b.periodo = :periodo
              AND (:semestre = 0 OR b.semestre IS NULL OR b.semestre = :semestre)
              AND (:carrera IS NULL OR b.carrera IS NULL OR b.carrera = :carrera)
            ORDER BY b.clave, bg.grupo_id
            """).param("periodo", cita.periodo())
                .param("semestre", cita.semestre())
                .param("carrera", carrera)
                .query((rs, row) -> {
                String clave = rs.getString("clave");
                String nombre = rs.getString("nombre");
                var bloque = bloques.computeIfAbsent(rs.getLong("id"),
                    id -> new BloqueOpcion(id, clave, nombre, new ArrayList<>()));
                long grupo = rs.getLong("grupo_id");
                if (!rs.wasNull()) bloque.grupos().add(grupo);
                return null;
            }).list();
        boolean tieneAdeudo = db.sql("""
            SELECT EXISTS (
                SELECT 1 FROM adeudos WHERE numero_control = :alumno AND NOT pagado
            )
            """).param("alumno", cita.alumno()).query(Boolean.class).single();
        return new Carga(cita.inicio(), cita.fin(), cita.finalizadaEn(), ahora, estado,
            creditos(cita.id()), cita.creditosMin(), cita.creditosMax(), cita.semestre() == 0 ? null : cita.semestre(),
            grupos, List.copyOf(bloques.values()), tieneAdeudo);
    }

    private static ResponseStatusException conflicto(String mensaje) {
        return new ResponseStatusException(HttpStatus.CONFLICT, mensaje);
    }

    private record Grupo(long id, long materiaId, int creditos) {}

    private record Cita(long id, String alumno, String periodo, Instant inicio,
                        int creditosMin, int creditosMax, Instant finalizadaEn, int semestre) {
        Instant fin() {
            return inicio.plusSeconds(20 * 60);
        }

        String estado(Instant ahora) {
            if (finalizadaEn != null) return "FINALIZADA";
            if (ahora.isBefore(inicio)) return "PENDIENTE";
            return ahora.isBefore(fin()) ? "ABIERTA" : "VENCIDA";
        }
    }

    private record Fila(long id, String clave, String materia, int creditos, boolean seleccionado, long disponibles) {}

    /** Sesión semanal de un grupo: día 1 = lunes ... 6 = sábado, horas en formato HH:mm. */
    public record Sesion(int dia, String inicio, String fin, String aula) {}

    public record Opcion(long id, String clave, String materia, int creditos, boolean seleccionado, long disponibles,
                         List<Sesion> horario) {}

    private record CitaInfo(long id, String periodo, boolean finalizada, int semestre) {}
    private record MateriaInfo(long grupoId, String clave, String materia, int creditos) {}
    private record BloqueInfo(String clave, String nombre) {}

    @Transactional(readOnly = true)
    public HorarioInscritoDTO obtenerHorarioInscrito(String alumno) {
        var citaOpt = db.sql("""
            SELECT c.id, c.periodo, c.finalizada_en, c.semestre
            FROM reinscripcion.cita c
            WHERE c.alumno = :alumno
            ORDER BY c.inicio DESC
            LIMIT 1
            """).param("alumno", alumno).query((rs, row) -> new CitaInfo(
                rs.getLong("id"),
                rs.getString("periodo"),
                rs.getTimestamp("finalizada_en") != null,
                rs.getInt("semestre")
            )).optional();

        if (citaOpt.isEmpty()) {
            return new HorarioInscritoDTO(false, "", "", "", 0, List.of(), List.of());
        }

        CitaInfo cInfo = citaOpt.get();
        long citaId = cInfo.id();
        boolean finalizada = cInfo.finalizada();
        String periodo = cInfo.periodo();

        var seleccionados = db.sql("""
            SELECT g.id, g.clave, m.nombre AS materia, m.creditos
            FROM reinscripcion.seleccion s
            JOIN reinscripcion.grupo g ON g.id = s.grupo_id
            JOIN reinscripcion.materia m ON m.id = g.materia_id
            WHERE s.cita_id = :cita
            ORDER BY m.nombre
            """).param("cita", citaId).query((rs, row) -> new MateriaInfo(
                rs.getLong("id"),
                rs.getString("clave"),
                rs.getString("materia"),
                rs.getInt("creditos")
            )).list();

        if (seleccionados.isEmpty()) {
            return new HorarioInscritoDTO(false, periodo, "", "", 0, List.of(), List.of());
        }

        var bloqueInfo = db.sql("""
            SELECT b.clave, b.nombre FROM reinscripcion.bloque_grupo bg
            JOIN reinscripcion.bloque b ON b.id = bg.bloque_id
            WHERE bg.grupo_id = :grupo LIMIT 1
            """).param("grupo", seleccionados.getFirst().grupoId()).query((rs, row) -> new BloqueInfo(
                rs.getString("clave"),
                rs.getString("nombre")
            )).optional().orElse(new BloqueInfo("", ""));

        var sesiones = db.sql("""
            SELECT h.grupo_id, m.nombre AS materia, g.clave AS clave_grupo,
                   h.dia, to_char(h.hora_inicio, 'HH24:MI') AS inicio,
                   to_char(h.hora_fin, 'HH24:MI') AS fin, h.aula
            FROM reinscripcion.seleccion s
            JOIN reinscripcion.grupo g ON g.id = s.grupo_id
            JOIN reinscripcion.materia m ON m.id = g.materia_id
            JOIN reinscripcion.horario h ON h.grupo_id = g.id
            WHERE s.cita_id = :cita
            ORDER BY h.dia, h.hora_inicio
            """).param("cita", citaId).query((rs, row) -> new HorarioItemDTO(
                rs.getLong("grupo_id"),
                rs.getString("materia"),
                rs.getString("clave_grupo"),
                rs.getInt("dia"),
                nombreDia(rs.getInt("dia")),
                rs.getString("inicio"),
                rs.getString("fin"),
                rs.getString("aula")
            )).list();

        int totalCreditos = seleccionados.stream().mapToInt(MateriaInfo::creditos).sum();
        List<MateriaInscritaDTO> materias = seleccionados.stream().map(m -> new MateriaInscritaDTO(
            m.materia(),
            m.clave(),
            m.creditos()
        )).toList();

        return new HorarioInscritoDTO(
            finalizada,
            periodo,
            bloqueInfo.clave(),
            bloqueInfo.nombre(),
            totalCreditos,
            materias,
            sesiones
        );
    }

    private static String nombreDia(int dia) {
        return switch (dia) {
            case 1 -> "Lunes";
            case 2 -> "Martes";
            case 3 -> "Miércoles";
            case 4 -> "Jueves";
            case 5 -> "Viernes";
            case 6 -> "Sábado";
            default -> "Día " + dia;
        };
    }

    public record HorarioItemDTO(long grupoId, String materia, String claveGrupo, int dia, String diaNombre, String inicio, String fin, String aula) {}
    public record MateriaInscritaDTO(String materia, String grupo, int creditos) {}
    public record HorarioInscritoDTO(boolean reinscrito, String periodo, String bloqueClave, String bloqueNombre, int totalCreditos, List<MateriaInscritaDTO> materias, List<HorarioItemDTO> sesiones) {}

    public record BloqueOpcion(long id, String clave, String nombre, List<Long> grupos) {}

    public record Carga(Instant inicio, Instant fin, Instant finalizadaEn, Instant horaServidor,
                        String estado, int creditos, int creditosMin, int creditosMax, Integer semestre, List<Opcion> grupos,
                        List<BloqueOpcion> bloques, boolean tieneAdeudo) {}
}
