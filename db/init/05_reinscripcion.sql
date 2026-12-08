CREATE TABLE inscripciones (
    id_inscripcion SERIAL PRIMARY KEY,
    id_periodo INTEGER NOT NULL REFERENCES periodos(id_periodo),
    numero_control VARCHAR(10) NOT NULL REFERENCES alumnos(numero_control),
    id_cita INTEGER NOT NULL REFERENCES citas_reinscripcion(id_cita),
    creditos_seleccionados INTEGER NOT NULL DEFAULT 0,
    estatus_proceso VARCHAR(25) NOT NULL DEFAULT 'BORRADOR',
    fecha_confirmacion_carga TIMESTAMP,
    fecha_pago_conciliado TIMESTAMP,
    CONSTRAINT uq_inscripcion_periodo UNIQUE (id_periodo, numero_control),
    CONSTRAINT chk_estatus_inscripcion CHECK (
        estatus_proceso IN ('BORRADOR', 'CARGA_CONFIRMADA', 'PAGO_PENDIENTE', 'INSCRITO', 'CANCELADA')
    )
);

CREATE TABLE detalle_inscripcion (
    id_detalle SERIAL PRIMARY KEY,
    id_inscripcion INTEGER NOT NULL REFERENCES inscripciones(id_inscripcion) ON DELETE CASCADE,
    id_grupo INTEGER NOT NULL REFERENCES grupos(id_grupo),
    tipo_curso VARCHAR(15) NOT NULL DEFAULT 'ORDINARIO',
    fecha_agregado TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_inscripcion_grupo UNIQUE (id_inscripcion, id_grupo),
    CONSTRAINT chk_tipo_curso_detalle CHECK (tipo_curso IN ('ORDINARIO', 'REPETICION', 'ESPECIAL'))
);