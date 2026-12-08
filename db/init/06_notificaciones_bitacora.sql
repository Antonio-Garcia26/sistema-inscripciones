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