BEGIN;

ALTER TABLE solicitudes.orden_pago ADD COLUMN concepto varchar(150);

ALTER TABLE solicitudes.caso_critico
    ADD COLUMN cita_inicio timestamptz,
    ADD COLUMN cita_coordinador text,
    ADD CONSTRAINT chk_caso_horario CHECK (
        (cita_inicio IS NULL AND cita_coordinador IS NULL)
        OR (cita_inicio IS NOT NULL AND cita_coordinador IS NOT NULL
            AND estado IN ('EN_REVISION', 'RESUELTO')
            AND extract(minute FROM cita_inicio AT TIME ZONE 'America/Mexico_City') IN (0, 30)
            AND extract(second FROM cita_inicio AT TIME ZONE 'America/Mexico_City') = 0)
    );

CREATE UNIQUE INDEX caso_horario_coordinador_uq
    ON solicitudes.caso_critico (cita_coordinador, cita_inicio) WHERE cita_inicio IS NOT NULL;
CREATE UNIQUE INDEX caso_horario_alumno_uq
    ON solicitudes.caso_critico (alumno_id, cita_inicio) WHERE cita_inicio IS NOT NULL;

COMMIT;
