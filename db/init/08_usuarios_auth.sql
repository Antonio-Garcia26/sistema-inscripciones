CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE usuarios (
    id_usuario      SERIAL PRIMARY KEY,
    username        VARCHAR(100) NOT NULL UNIQUE,
    password_hash   VARCHAR(100) NOT NULL,
    rol             VARCHAR(20)  NOT NULL CHECK (rol IN ('ALUMNO','COORDINADOR','FINANZAS','ADMIN')),
    numero_control  VARCHAR(10)  UNIQUE REFERENCES alumnos(numero_control) ON DELETE CASCADE,
    nombre_completo VARCHAR(150),
    activo          BOOLEAN      NOT NULL DEFAULT TRUE,
    creado_en       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (username = lower(username)),
    CHECK ((rol = 'ALUMNO') = (numero_control IS NOT NULL))
);

CREATE INDEX usuarios_rol_idx ON usuarios (rol, activo);