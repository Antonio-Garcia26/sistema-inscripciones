BEGIN;

CREATE SCHEMA IF NOT EXISTS solicitudes;

CREATE TABLE solicitudes.orden_pago (
    id uuid PRIMARY KEY,
    alumno_id text NOT NULL,
    adeudo_id text NOT NULL,
    referencia text NOT NULL UNIQUE CHECK (btrim(referencia) <> ''),
    monto_centavos bigint NOT NULL CHECK (monto_centavos > 0),
    moneda char(3) NOT NULL CHECK (moneda ~ '^[A-Z]{3}$'),
    vence_en timestamptz NOT NULL,
    alumno_nombre text NOT NULL,
    alumno_matricula text NOT NULL,
    alumno_carrera text NOT NULL,
    alumno_correo text NOT NULL,
    periodo text NOT NULL,
    creada_en timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (vence_en > creada_en)
);
CREATE INDEX orden_pago_alumno_idx ON solicitudes.orden_pago (alumno_id, creada_en DESC);
CREATE INDEX orden_pago_adeudo_idx ON solicitudes.orden_pago (alumno_id, adeudo_id, vence_en DESC);

CREATE TABLE solicitudes.factura (
    folio uuid PRIMARY KEY,
    alumno_id text NOT NULL,
    pago_id text NOT NULL UNIQUE,
    rfc varchar(13) NOT NULL CHECK (length(rfc) BETWEEN 12 AND 13),
    razon_social varchar(200) NOT NULL CHECK (btrim(razon_social) <> ''),
    codigo_postal char(5) NOT NULL CHECK (codigo_postal ~ '^[0-9]{5}$'),
    regimen_fiscal char(3) NOT NULL CHECK (regimen_fiscal ~ '^[0-9]{3}$'),
    uso_cfdi char(3) NOT NULL CHECK (uso_cfdi ~ '^[A-Z0-9]{3}$'),
    correo varchar(254) NOT NULL,
    estado text NOT NULL DEFAULT 'RECIBIDA' CHECK (estado IN ('RECIBIDA', 'EMITIDA', 'RECHAZADA')),
    creada_en timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX factura_alumno_idx ON solicitudes.factura (alumno_id, creada_en DESC);

CREATE TABLE solicitudes.caso_critico (
    folio uuid PRIMARY KEY,
    alumno_id text NOT NULL,
    alumno_nombre text NOT NULL,
    alumno_matricula text NOT NULL,
    asunto varchar(120) NOT NULL CHECK (btrim(asunto) <> ''),
    descripcion varchar(2000) NOT NULL CHECK (btrim(descripcion) <> ''),
    estado text NOT NULL DEFAULT 'RECIBIDO' CHECK (estado IN ('RECIBIDO', 'EN_REVISION', 'RESUELTO')),
    respuesta varchar(2000),
    coordinador_id text,
    creado_en timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    version integer NOT NULL DEFAULT 0 CHECK (version >= 0),
    CHECK (
        (estado = 'RECIBIDO' AND coordinador_id IS NULL AND respuesta IS NULL)
        OR (estado = 'EN_REVISION' AND coordinador_id IS NOT NULL)
        OR (estado = 'RESUELTO' AND coordinador_id IS NOT NULL AND nullif(btrim(respuesta), '') IS NOT NULL)
    )
);
CREATE INDEX caso_alumno_idx ON solicitudes.caso_critico (alumno_id, creado_en DESC);
CREATE INDEX caso_bandeja_idx ON solicitudes.caso_critico (estado, creado_en);

COMMIT;
