CREATE TABLE adeudos (
    id_adeudo SERIAL PRIMARY KEY,
    numero_control VARCHAR(10) NOT NULL REFERENCES alumnos(numero_control),
    area_origen VARCHAR(30) NOT NULL,
    concepto VARCHAR(150) NOT NULL,
    monto NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    pagado BOOLEAN NOT NULL DEFAULT FALSE,
    fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_liquidacion TIMESTAMP,
    CONSTRAINT chk_adeudo_monto CHECK (monto >= 0)
);