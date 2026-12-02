CREATE TABLE docentes (
    id_docente SERIAL PRIMARY KEY,
    rfc VARCHAR(13) NOT NULL UNIQUE,
    nombre_completo VARCHAR(150) NOT NULL,
    correo_institucional VARCHAR(100) NOT NULL UNIQUE,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE alumnos (
    numero_control VARCHAR(10) PRIMARY KEY,
    id_carrera INTEGER NOT NULL REFERENCES carreras(id_carrera),
    nombre VARCHAR(80) NOT NULL,
    apellido_paterno VARCHAR(60) NOT NULL,
    apellido_materno VARCHAR(60),
    correo_institucional VARCHAR(100) NOT NULL UNIQUE,
    semestre_actual INTEGER NOT NULL DEFAULT 1,
    promedio_general NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    promedio_periodo_anterior NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    creditos_acumulados INTEGER NOT NULL DEFAULT 0,
    materias_reprobadas_pendientes INTEGER NOT NULL DEFAULT 0,
    en_curso_especial BOOLEAN NOT NULL DEFAULT FALSE,
    estatus_academico VARCHAR(20) NOT NULL DEFAULT 'VIGENTE',
    CONSTRAINT chk_alumno_semestre CHECK (semestre_actual BETWEEN 1 AND 15),
    CONSTRAINT chk_alumno_promedios CHECK (
        promedio_general BETWEEN 0.00 AND 100.00 AND 
        promedio_periodo_anterior BETWEEN 0.00 AND 100.00
    ),
    CONSTRAINT chk_alumno_estatus CHECK (estatus_academico IN ('VIGENTE', 'BAJA_TEMPORAL', 'BAJA_DEFINITIVA', 'EGRESADO'))
);