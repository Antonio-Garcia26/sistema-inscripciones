CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE periodos (
    id_periodo SERIAL PRIMARY KEY,
    clave_periodo VARCHAR(10) NOT NULL UNIQUE,
    nombre VARCHAR(60) NOT NULL,
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE NOT NULL,
    inicio_reinscripciones TIMESTAMP NOT NULL,
    fin_reinscripciones TIMESTAMP NOT NULL,
    estatus VARCHAR(15) NOT NULL DEFAULT 'PLANEACION',
    CONSTRAINT chk_periodo_fechas CHECK (fecha_fin > fecha_inicio),
    CONSTRAINT chk_periodo_reinsc CHECK (fin_reinscripciones > inicio_reinscripciones),
    CONSTRAINT chk_periodo_estatus CHECK (estatus IN ('PLANEACION', 'ACTIVO', 'CERRADO'))
);

CREATE TABLE carreras (
    id_carrera SERIAL PRIMARY KEY,
    clave_oficial VARCHAR(20) NOT NULL UNIQUE,
    nombre VARCHAR(120) NOT NULL,
    siglas VARCHAR(10) NOT NULL UNIQUE,
    creditos_totales INTEGER NOT NULL DEFAULT 260,
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT chk_carrera_creditos CHECK (creditos_totales > 0)
);

CREATE TABLE materias (
    id_materia SERIAL PRIMARY KEY,
    clave_materia VARCHAR(15) NOT NULL UNIQUE,
    nombre VARCHAR(120) NOT NULL,
    creditos INTEGER NOT NULL,
    CONSTRAINT chk_creditos_positivos CHECK (creditos > 0)
);

CREATE TABLE reticula (
    id_reticula SERIAL PRIMARY KEY,
    id_carrera INTEGER NOT NULL REFERENCES carreras(id_carrera) ON DELETE RESTRICT,
    id_materia INTEGER NOT NULL REFERENCES materias(id_materia) ON DELETE RESTRICT,
    semestre_sugerido INTEGER NOT NULL,
    es_especialidad BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT uq_carrera_materia UNIQUE (id_carrera, id_materia),
    CONSTRAINT chk_semestre_reticula CHECK (semestre_sugerido BETWEEN 1 AND 12)
);

CREATE TABLE seriacion_materias (
    id_seriacion SERIAL PRIMARY KEY,
    id_carrera INTEGER NOT NULL REFERENCES carreras(id_carrera),
    id_materia_objetivo INTEGER NOT NULL REFERENCES materias(id_materia),
    id_materia_requisito INTEGER NOT NULL REFERENCES materias(id_materia),
    CONSTRAINT uq_seriacion UNIQUE (id_carrera, id_materia_objetivo, id_materia_requisito),
    CONSTRAINT chk_no_auto_requisito CHECK (id_materia_objetivo <> id_materia_requisito)
);

CREATE TABLE aulas (
    id_aula SERIAL PRIMARY KEY,
    edificio VARCHAR(10) NOT NULL,
    salon VARCHAR(20) NOT NULL,
    capacidad_maxima INTEGER NOT NULL,
    CONSTRAINT uq_edificio_salon UNIQUE (edificio, salon),
    CONSTRAINT chk_capacidad_aula CHECK (capacidad_maxima > 0)
);

CREATE TABLE bloques_horarios (
    id_bloque SERIAL PRIMARY KEY,
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,
    turno VARCHAR(15) NOT NULL,
    CONSTRAINT uq_bloque_tiempo UNIQUE (hora_inicio, hora_fin),
    CONSTRAINT chk_bloque_orden CHECK (hora_fin > hora_inicio),
    CONSTRAINT chk_bloque_turno CHECK (turno IN ('MATUTINO', 'VESPERTINO'))
);