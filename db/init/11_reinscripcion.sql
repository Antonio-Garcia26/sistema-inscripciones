CREATE SCHEMA IF NOT EXISTS reinscripcion;

CREATE TABLE reinscripcion.cita (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    alumno text NOT NULL,
    periodo text NOT NULL,
    inicio timestamptz NOT NULL,
    creditos_min integer NOT NULL CHECK (creditos_min >= 0),
    creditos_max integer NOT NULL CHECK (creditos_max >= creditos_min),
    finalizada_en timestamptz,
    -- Semestre que cursará el alumno; limita los bloques que puede elegir. NULL = todos.
    semestre smallint CHECK (semestre BETWEEN 1 AND 12),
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

-- Una sesión por día (1 = lunes ... 6 = sábado) para cada grupo.
CREATE TABLE reinscripcion.horario (
    grupo_id bigint NOT NULL REFERENCES reinscripcion.grupo ON DELETE CASCADE,
    dia smallint NOT NULL CHECK (dia BETWEEN 1 AND 6),
    hora_inicio time NOT NULL,
    hora_fin time NOT NULL CHECK (hora_fin > hora_inicio),
    aula text NOT NULL DEFAULT '',
    PRIMARY KEY (grupo_id, dia)
);

-- Bloque: paquete de grupos (las materias del semestre) con horario ya armado.
CREATE TABLE reinscripcion.bloque (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    periodo text NOT NULL,
    clave text NOT NULL,
    nombre text NOT NULL DEFAULT '',
    -- Semestre al que pertenece el bloque según la retícula. NULL = cualquier semestre.
    semestre smallint CHECK (semestre BETWEEN 1 AND 12),
    -- Siglas de la carrera (ej. ISIC, IIND, IMEC, ITIC, IQUE, IGEM). NULL = general.
    carrera text,
    UNIQUE (periodo, clave)
);

CREATE TABLE reinscripcion.bloque_grupo (
    bloque_id bigint NOT NULL REFERENCES reinscripcion.bloque ON DELETE CASCADE,
    grupo_id bigint NOT NULL REFERENCES reinscripcion.grupo ON DELETE CASCADE,
    PRIMARY KEY (bloque_id, grupo_id)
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
