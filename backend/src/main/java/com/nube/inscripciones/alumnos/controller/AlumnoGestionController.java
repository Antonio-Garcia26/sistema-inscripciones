package com.nube.inscripciones.alumnos.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.security.Principal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/alumnos/gestion")
@PreAuthorize("hasAnyRole('COORDINADOR', 'ADMIN')")
public class AlumnoGestionController {

    private final JdbcClient db;
    private final PasswordEncoder passwordEncoder;
    private static final Pattern CONTROL_PATTERN = Pattern.compile("^[0-9A-Za-z]{8,10}$");

    public AlumnoGestionController(JdbcClient db, PasswordEncoder passwordEncoder) {
        this.db = db;
        this.passwordEncoder = passwordEncoder;
    }

    public record NuevoAlumnoDTO(
            String numeroControl,
            String nombre,
            String apellidoPaterno,
            String apellidoMaterno,
            Integer idCarrera,
            Integer semestreActual,
            BigDecimal promedioGeneral,
            String password
    ) {}

    public record RegistroExitosoDTO(
            String numeroControl,
            String nombreCompleto,
            String carrera,
            Integer semestre,
            BigDecimal promedio,
            String mensaje
    ) {}

    @GetMapping("/carreras")
    public List<Map<String, Object>> listarCarreras() {
        return db.sql("SELECT id_carrera, siglas, nombre FROM carreras ORDER BY id_carrera")
                .query().listOfRows();
    }

    @PostMapping("/registrar")
    @Transactional
    public ResponseEntity<RegistroExitosoDTO> registrarAlumno(
            @RequestBody NuevoAlumnoDTO req,
            Principal principal
    ) {
        // --- 1. VALIDACIONES PREVIAS ESTRICTAS ---
        if (req == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Los datos del estudiante son obligatorios.");
        }

        String control = req.numeroControl() != null ? req.numeroControl().trim().toUpperCase() : "";
        if (!CONTROL_PATTERN.matcher(control).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El número de control debe tener entre 8 y 10 caracteres alfanuméricos (ej. 22280500).");
        }

        String nombre = req.nombre() != null ? req.nombre().trim() : "";
        String paterno = req.apellidoPaterno() != null ? req.apellidoPaterno().trim() : "";
        String materno = req.apellidoMaterno() != null ? req.apellidoMaterno().trim() : "";
        if (nombre.length() < 2 || paterno.length() < 2) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El nombre y apellido paterno son obligatorios y deben tener al menos 2 letras.");
        }

        Integer idCarrera = req.idCarrera();
        if (idCarrera == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Debes seleccionar una carrera válida.");
        }

        var carreraInfo = db.sql("SELECT siglas, nombre FROM carreras WHERE id_carrera = :carrera")
                .param("carrera", idCarrera)
                .query().listOfRows();
        if (carreraInfo.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La carrera seleccionada no existe en el catálogo.");
        }

        int semestre = req.semestreActual() != null ? req.semestreActual() : 1;
        if (semestre < 1 || semestre > 9) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El semestre debe estar comprendido entre 1 y 9.");
        }

        BigDecimal promedio = req.promedioGeneral() != null ? req.promedioGeneral() : BigDecimal.valueOf(85.00);
        if (promedio.compareTo(BigDecimal.ZERO) < 0 || promedio.compareTo(BigDecimal.valueOf(100.00)) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El promedio debe ser un número entre 0.00 y 100.00.");
        }

        String passRaw = (req.password() != null && !req.password().trim().isEmpty())
                ? req.password().trim()
                : "Demo1234!";

        // --- 2. VERIFICAR DUPLICADOS ---
        boolean existeAlumno = db.sql("SELECT EXISTS(SELECT 1 FROM alumnos WHERE numero_control = :control)")
                .param("control", control).query(Boolean.class).single();
        if (existeAlumno) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "El número de control " + control + " ya se encuentra registrado en el sistema.");
        }

        boolean existeUsuario = db.sql("SELECT EXISTS(SELECT 1 FROM usuarios WHERE username = :user)")
                .param("user", control).query(Boolean.class).single();
        if (existeUsuario) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Ya existe un usuario con el identificador " + control + ".");
        }

        String correo = "l" + control.toLowerCase() + "@toluca.tecnm.mx";

        // --- 3. INSERCIÓN EN TABLA ALUMNOS ---
        db.sql("""
                INSERT INTO alumnos (
                    numero_control, id_carrera, nombre, apellido_paterno, apellido_materno,
                    correo_institucional, semestre_actual, promedio_general, promedio_periodo_anterior,
                    creditos_acumulados, materias_reprobadas_pendientes, en_curso_especial, estatus_academico
                ) VALUES (
                    :control, :carrera, :nombre, :paterno, :materno,
                    :correo, :semestre, :promedio, :promedio,
                    :creditos, 0, false, 'VIGENTE'
                )
                """)
                .param("control", control)
                .param("carrera", idCarrera)
                .param("nombre", nombre)
                .param("paterno", paterno)
                .param("materno", materno.isEmpty() ? null : materno)
                .param("correo", correo)
                .param("semestre", semestre)
                .param("promedio", promedio)
                .param("creditos", (semestre - 1) * 28)
                .update();

        // --- 4. INSERCIÓN EN TABLA USUARIOS CON CONTRASEÑA CIFRADA ---
        String passHash = passwordEncoder.encode(passRaw);
        String nombreCompleto = nombre + " " + paterno + (materno.isEmpty() ? "" : " " + materno);
        db.sql("""
                INSERT INTO usuarios (username, password_hash, rol, numero_control, nombre_completo, activo)
                VALUES (lower(:user), :pass, 'ALUMNO', :control, :nombreCompleto, true)
                """)
                .param("user", control)
                .param("pass", passHash)
                .param("control", control)
                .param("nombreCompleto", nombreCompleto)
                .update();

        // --- 5. ASIGNAR CITA DE REINSCRIPCIÓN AUTOMÁTICA EN SLOT ACTIVO ---
        db.sql("""
                INSERT INTO reinscripcion.cita (
                    periodo, alumno, semestre, creditos_min, creditos_max, inicio
                ) VALUES (
                    'DEMO7', :control, :semestre, 20, 36, clock_timestamp() - interval '2 minutes'
                ) ON CONFLICT (alumno, periodo) DO NOTHING
                """)
                .param("control", control)
                .param("semestre", semestre)
                .update();

        Map<String, Object> cInfo = carreraInfo.getFirst();
        String siglaCarrera = String.valueOf(cInfo.get("siglas"));

        return ResponseEntity.status(HttpStatus.CREATED).body(new RegistroExitosoDTO(
                control,
                nombreCompleto,
                siglaCarrera + " - " + cInfo.get("nombre"),
                semestre,
                promedio,
                "Estudiante dado de alta exitosamente con turno activo de reinscripción por bloques."
        ));
    }
}
