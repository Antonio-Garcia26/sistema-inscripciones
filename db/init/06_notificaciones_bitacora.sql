CREATE TABLE bitacora_auditoria (
    id_bitacora BIGSERIAL PRIMARY KEY,
    tabla_afectada VARCHAR(50) NOT NULL,
    operacion VARCHAR(10) NOT NULL,
    registro_id VARCHAR(50) NOT NULL,
    usuario_db VARCHAR(60) NOT NULL DEFAULT CURRENT_USER,
    datos_anteriores JSONB,
    datos_nuevos JSONB,
    fecha_evento TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS notificaciones (
    id_notificacion SERIAL PRIMARY KEY,
    numero_control VARCHAR(10) NOT NULL REFERENCES alumnos(numero_control) ON DELETE CASCADE,
    id_cita INT NULL REFERENCES citas_reinscripcion(id_cita) ON DELETE SET NULL,
    tipo VARCHAR(30) NOT NULL,
    asunto VARCHAR(150) NOT NULL,
    mensaje TEXT NOT NULL,
    clave_evento VARCHAR(120) UNIQUE,
    leida BOOLEAN NOT NULL DEFAULT FALSE,
    creado TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS comprobantes (
    id_comprobante SERIAL PRIMARY KEY,
    folio VARCHAR(40) NOT NULL UNIQUE,
    tipo VARCHAR(20) NOT NULL,
    numero_control VARCHAR(10) NOT NULL REFERENCES alumnos(numero_control) ON DELETE CASCADE,
    referencia_origen VARCHAR(100) NOT NULL,
    emitido TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tipo, referencia_origen)
);

CREATE TABLE IF NOT EXISTS envios_correo (
    id_envio SERIAL PRIMARY KEY,
    id_comprobante INT NULL REFERENCES comprobantes(id_comprobante) ON DELETE SET NULL,
    numero_control VARCHAR(10) NOT NULL REFERENCES alumnos(numero_control) ON DELETE CASCADE,
    destinatario VARCHAR(120) NOT NULL,
    asunto VARCHAR(150) NOT NULL,
    estado VARCHAR(25) NOT NULL,
    detalle TEXT NULL,
    creado TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    enviado_en TIMESTAMP NULL
);
