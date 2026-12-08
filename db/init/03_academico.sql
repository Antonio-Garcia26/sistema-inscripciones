CREATE TABLE grupos (
    id_grupo SERIAL PRIMARY KEY,
    id_periodo INTEGER NOT NULL REFERENCES periodos(id_periodo),
    id_materia INTEGER NOT NULL REFERENCES materias(id_materia),
    id_docente INTEGER REFERENCES docentes(id_docente),
    clave_grupo VARCHAR(10) NOT NULL,
    cupo_maximo INTEGER NOT NULL,
    cupo_ocupado INTEGER NOT NULL DEFAULT 0,
    estatus VARCHAR(15) NOT NULL DEFAULT 'ABIERTO',
    CONSTRAINT uq_periodo_materia_grupo UNIQUE (id_periodo, id_materia, clave_grupo),
    CONSTRAINT chk_cupos_validos CHECK (cupo_maximo > 0 AND cupo_ocupado >= 0 AND cupo_ocupado <= cupo_maximo),
    CONSTRAINT chk_grupo_estatus CHECK (estatus IN ('ABIERTO', 'CERRADO', 'CANCELADO'))
);

CREATE TABLE horarios_grupo (
    id_horario SERIAL PRIMARY KEY,
    id_grupo INTEGER NOT NULL REFERENCES grupos(id_grupo) ON DELETE CASCADE,
    id_aula INTEGER NOT NULL REFERENCES aulas(id_aula),
    id_bloque INTEGER NOT NULL REFERENCES bloques_horarios(id_bloque),
    dia_semana INTEGER NOT NULL,
    CONSTRAINT uq_grupo_dia_bloque UNIQUE (id_grupo, dia_semana, id_bloque),
    CONSTRAINT chk_dia_semana CHECK (dia_semana BETWEEN 1 AND 6)
);

CREATE TABLE cardex (
    id_cardex SERIAL PRIMARY KEY,
    numero_control VARCHAR(10) NOT NULL REFERENCES alumnos(numero_control),
    id_materia INTEGER NOT NULL REFERENCES materias(id_materia),
    id_periodo INTEGER NOT NULL REFERENCES periodos(id_periodo),
    calificacion INTEGER NOT NULL,
    oportunidad VARCHAR(15) NOT NULL,
    acreditada BOOLEAN GENERATED ALWAYS AS (calificacion >= 70) STORED,
    CONSTRAINT uq_cardex_intento UNIQUE (numero_control, id_materia, id_periodo),
    CONSTRAINT chk_calificacion_tecnm CHECK (calificacion BETWEEN 0 AND 100),
    CONSTRAINT chk_oportunidad_tecnm CHECK (oportunidad IN ('ORDINARIO', 'REPETICION', 'ESPECIAL', 'EQUIVALENCIA'))
);

CREATE TABLE citas_reinscripcion (
    id_cita SERIAL PRIMARY KEY,
    id_periodo INTEGER NOT NULL REFERENCES periodos(id_periodo),
    numero_control VARCHAR(10) NOT NULL REFERENCES alumnos(numero_control),
    fecha_hora_inicio TIMESTAMP NOT NULL,
    fecha_hora_fin TIMESTAMP NOT NULL,
    creditos_minimos INTEGER NOT NULL DEFAULT 18,
    creditos_maximos INTEGER NOT NULL DEFAULT 36,
    estatus VARCHAR(20) NOT NULL DEFAULT 'PROGRAMADA',
    reprogramada BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT uq_cita_alumno_periodo UNIQUE (id_periodo, numero_control),
    CONSTRAINT chk_ventana_cita CHECK (fecha_hora_fin > fecha_hora_inicio),
    CONSTRAINT chk_rango_creditos_cita CHECK (creditos_minimos >= 0 AND creditos_maximos >= creditos_minimos),
    CONSTRAINT chk_cita_estatus CHECK (estatus IN ('PROGRAMADA', 'EN_CURSO', 'CONCLUIDA', 'EXPIRADA', 'REPROGRAMADA'))
);

CREATE TABLE historial_reprogramaciones (
    id_reprogramacion SERIAL PRIMARY KEY,
    id_cita INTEGER NOT NULL REFERENCES citas_reinscripcion(id_cita),
    fecha_inicio_anterior TIMESTAMP NOT NULL,
    fecha_fin_anterior TIMESTAMP NOT NULL,
    fecha_inicio_nueva TIMESTAMP NOT NULL,
    fecha_fin_nueva TIMESTAMP NOT NULL,
    motivo TEXT NOT NULL,
    usuario_autoriza VARCHAR(80) NOT NULL,
    fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);