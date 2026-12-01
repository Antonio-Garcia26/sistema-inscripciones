CREATE SCHEMA IF NOT EXISTS reinscripcion;

CREATE TABLE reinscripcion.cita (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    alumno text NOT NULL,
    periodo text NOT NULL,
    inicio timestamptz NOT NULL,
    creditos_min integer NOT NULL CHECK (creditos_min >= 0),
    creditos_max integer NOT NULL CHECK (creditos_max >= creditos_min),
    finalizada_en timestamptz,
    UNIQUE (alumno, periodo)
);

CREATE TABLE reinscripcion.materia (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre text NOT NULL,
    creditos integer NOT NULL CHECK (creditos > 0)
);

CREATE TABLE reinscripcion.grupo (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    periodo text NOT NULL,
    materia_id bigint NOT NULL REFERENCES reinscripcion.materia,
    clave text NOT NULL,
    cupo integer NOT NULL CHECK (cupo >= 0),
    UNIQUE (periodo, materia_id, clave)
);

CREATE TABLE reinscripcion.historial (
    alumno text NOT NULL,
    materia_id bigint NOT NULL REFERENCES reinscripcion.materia,
    intentos integer NOT NULL CHECK (intentos >= 0),
    intentos_max integer NOT NULL CHECK (intentos_max > 0),
    aprobada boolean NOT NULL,
    PRIMARY KEY (alumno, materia_id)
);

CREATE TABLE reinscripcion.seleccion (
    cita_id bigint NOT NULL REFERENCES reinscripcion.cita,
    grupo_id bigint NOT NULL REFERENCES reinscripcion.grupo,
    PRIMARY KEY (cita_id, grupo_id)
);

CREATE INDEX seleccion_por_grupo ON reinscripcion.seleccion (grupo_id);
