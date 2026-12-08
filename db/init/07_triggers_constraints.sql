CREATE INDEX idx_grupos_periodo_materia ON grupos(id_periodo, id_materia) WHERE estatus = 'ABIERTO';
CREATE INDEX idx_horarios_grupo_lookup ON horarios_grupo(id_grupo, dia_semana, id_bloque);
CREATE INDEX idx_cardex_alumno_materia ON cardex(numero_control, id_materia, acreditada);
CREATE INDEX idx_adeudos_pendientes ON adeudos(numero_control) WHERE pagado = FALSE;
CREATE INDEX idx_citas_ventana ON citas_reinscripcion(id_periodo, fecha_hora_inicio, fecha_hora_fin);
CREATE INDEX idx_inscripciones_estatus ON inscripciones(id_periodo, estatus_proceso);
CREATE INDEX idx_bitacora_tabla_fecha ON bitacora_auditoria(tabla_afectada, fecha_evento DESC);

CREATE OR REPLACE FUNCTION fn_evaluar_oportunidad_materia(
    p_num_control VARCHAR,
    p_id_materia INTEGER
)
RETURNS VARCHAR AS $$
DECLARE
    v_ya_aprobada BOOLEAN;
    v_intentos_reprobados INTEGER;
BEGIN
    SELECT EXISTS(
        SELECT 1 FROM cardex 
        WHERE numero_control = p_num_control 
          AND id_materia = p_id_materia 
          AND acreditada = TRUE
    ) INTO v_ya_aprobada;

    IF v_ya_aprobada THEN
        RETURN 'YA_ACREDITADA';
    END IF;

    SELECT COUNT(*) INTO v_intentos_reprobados
    FROM cardex
    WHERE numero_control = p_num_control 
      AND id_materia = p_id_materia 
      AND acreditada = FALSE;

    IF v_intentos_reprobados = 0 THEN
        RETURN 'ORDINARIO';
    ELSIF v_intentos_reprobados = 1 THEN
        RETURN 'REPETICION';
    ELSIF v_intentos_reprobados = 2 THEN
        RETURN 'ESPECIAL';
    ELSE
        RETURN 'BAJA_POR_ESPECIAL';
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_recalcular_estado_alumno(p_num_control VARCHAR)
RETURNS VOID AS $$
DECLARE
    v_promedio_general NUMERIC(5,2);
    v_creditos_aprobados INTEGER;
    v_ultimo_periodo INTEGER;
    v_promedio_anterior NUMERIC(5,2);
    v_reprobadas_sin_acreditar INTEGER;
    v_tiene_especial BOOLEAN;
BEGIN
    WITH ultimos_intentos AS (
        SELECT DISTINCT ON (c.id_materia) 
            c.id_materia, c.calificacion, c.acreditada, m.creditos
        FROM cardex c
        JOIN materias m ON c.id_materia = m.id_materia
        WHERE c.numero_control = p_num_control
        ORDER BY c.id_materia, c.id_periodo DESC, c.id_cardex DESC
    )
    SELECT 
        COALESCE(ROUND(SUM(calificacion * creditos)::NUMERIC / NULLIF(SUM(creditos), 0), 2), 0.00),
        COALESCE(SUM(CASE WHEN acreditada THEN creditos ELSE 0 END), 0),
        COALESCE(COUNT(*) FILTER (WHERE NOT acreditada), 0)
    INTO v_promedio_general, v_creditos_aprobados, v_reprobadas_sin_acreditar
    FROM ultimos_intentos;

    SELECT EXISTS(
        SELECT id_materia
        FROM cardex
        WHERE numero_control = p_num_control
        GROUP BY id_materia
        HAVING BOOL_OR(acreditada) = FALSE AND COUNT(*) >= 2
    ) INTO v_tiene_especial;

    SELECT id_periodo INTO v_ultimo_periodo
    FROM cardex
    WHERE numero_control = p_num_control
    ORDER BY id_periodo DESC
    LIMIT 1;

    IF v_ultimo_periodo IS NOT NULL THEN
        SELECT COALESCE(ROUND(SUM(c.calificacion * m.creditos)::NUMERIC / NULLIF(SUM(m.creditos), 0), 2), 0.00)
        INTO v_promedio_anterior
        FROM cardex c
        JOIN materias m ON c.id_materia = m.id_materia
        WHERE c.numero_control = p_num_control AND c.id_periodo = v_ultimo_periodo;
    ELSE
        v_promedio_anterior := 0.00;
    END IF;

    UPDATE alumnos
    SET promedio_general = v_promedio_general,
        promedio_periodo_anterior = v_promedio_anterior,
        creditos_acumulados = v_creditos_aprobados,
        materias_reprobadas_pendientes = v_reprobadas_sin_acreditar,
        en_curso_especial = v_tiene_especial
    WHERE numero_control = p_num_control;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE PROCEDURE sp_asignar_citas_periodo(
    p_id_periodo INTEGER,
    p_fecha_inicio_jornada TIMESTAMP,
    p_alumnos_por_bloque INTEGER DEFAULT 30
)
LANGUAGE plpgsql AS $$
DECLARE
    rec RECORD;
    v_contador INTEGER := 0;
    v_bloque_actual INTEGER := 0;
    v_inicio_cita TIMESTAMP;
    v_fin_cita TIMESTAMP;
    v_cred_max INTEGER;
BEGIN
    FOR rec IN (
        SELECT numero_control, promedio_periodo_anterior, promedio_general, en_curso_especial
        FROM alumnos
        WHERE estatus_academico = 'VIGENTE'
        ORDER BY 
            en_curso_especial ASC,
            promedio_periodo_anterior DESC, 
            promedio_general DESC, 
            numero_control ASC
    ) LOOP
        v_bloque_actual := v_contador / p_alumnos_por_bloque;
        v_inicio_cita := p_fecha_inicio_jornada + (v_bloque_actual * INTERVAL '20 minutes');
        v_fin_cita := v_inicio_cita + INTERVAL '20 minutes';
        v_cred_max := CASE WHEN rec.en_curso_especial THEN 22 ELSE 36 END;

        INSERT INTO citas_reinscripcion (
            id_periodo, numero_control, fecha_hora_inicio, fecha_hora_fin, creditos_maximos
        ) VALUES (
            p_id_periodo, rec.numero_control, v_inicio_cita, v_fin_cita, v_cred_max
        )
        ON CONFLICT (id_periodo, numero_control) DO NOTHING;

        v_contador := v_contador + 1;
    END LOOP;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_reprogramar_cita(
    p_id_cita INTEGER,
    p_nueva_fecha_inicio TIMESTAMP,
    p_motivo TEXT,
    p_usuario_autoriza VARCHAR
)
LANGUAGE plpgsql AS $$
DECLARE
    v_inicio_ant TIMESTAMP;
    v_fin_ant TIMESTAMP;
    v_nueva_fin TIMESTAMP;
BEGIN
    SELECT fecha_hora_inicio, fecha_hora_fin 
    INTO v_inicio_ant, v_fin_ant
    FROM citas_reinscripcion
    WHERE id_cita = p_id_cita
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'La cita con ID % no existe.', p_id_cita;
    END IF;

    v_nueva_fin := p_nueva_fecha_inicio + INTERVAL '20 minutes';

    INSERT INTO historial_reprogramaciones (
        id_cita, fecha_inicio_anterior, fecha_fin_anterior, 
        fecha_inicio_nueva, fecha_fin_nueva, motivo, usuario_autoriza
    ) VALUES (
        p_id_cita, v_inicio_ant, v_fin_ant, 
        p_nueva_fecha_inicio, v_nueva_fin, p_motivo, p_usuario_autoriza
    );

    UPDATE citas_reinscripcion
    SET fecha_hora_inicio = p_nueva_fecha_inicio,
        fecha_hora_fin = v_nueva_fin,
        estatus = 'REPROGRAMADA',
        reprogramada = TRUE
    WHERE id_cita = p_id_cita;
END;
$$;

CREATE OR REPLACE FUNCTION trg_fn_actualizar_cardex()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        PERFORM fn_recalcular_estado_alumno(OLD.numero_control);
    ELSE
        PERFORM fn_recalcular_estado_alumno(NEW.numero_control);
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_cardex_recalculo
AFTER INSERT OR UPDATE OR DELETE ON cardex
FOR EACH ROW EXECUTE FUNCTION trg_fn_actualizar_cardex();

CREATE OR REPLACE FUNCTION trg_fn_control_carga_academica()
RETURNS TRIGGER AS $$
DECLARE
    v_cupo_max INTEGER;
    v_cupo_ocu INTEGER;
    v_cita_inicio TIMESTAMP;
    v_cita_fin TIMESTAMP;
    v_creditos_maximos INTEGER;
    v_adeudos INTEGER;
    v_id_materia INTEGER;
    v_creditos_materia INTEGER;
    v_creditos_actuales INTEGER;
    v_num_control VARCHAR(10);
    v_oportunidad VARCHAR(20);
BEGIN
    IF TG_OP = 'INSERT' THEN
        SELECT i.numero_control, i.creditos_seleccionados, c.fecha_hora_inicio, c.fecha_hora_fin, c.creditos_maximos
        INTO v_num_control, v_creditos_actuales, v_cita_inicio, v_cita_fin, v_creditos_maximos
        FROM inscripciones i
        JOIN citas_reinscripcion c ON i.id_cita = c.id_cita
        WHERE i.id_inscripcion = NEW.id_inscripcion;

        SELECT COUNT(*) INTO v_adeudos FROM adeudos 
        WHERE numero_control = v_num_control AND pagado = FALSE;
        IF v_adeudos > 0 THEN
            RAISE EXCEPTION 'El alumno % tiene % adeudo(s) pendiente(s).', v_num_control, v_adeudos;
        END IF;

        IF CURRENT_TIMESTAMP < v_cita_inicio OR CURRENT_TIMESTAMP > v_cita_fin THEN
            RAISE EXCEPTION 'Fuera de ventana de reinscripción. Cita válida de % a %.', 
                v_cita_inicio, v_cita_fin;
        END IF;

        SELECT g.cupo_maximo, g.cupo_ocupado, g.id_materia, m.creditos
        INTO v_cupo_max, v_cupo_ocu, v_id_materia, v_creditos_materia
        FROM grupos g
        JOIN materias m ON g.id_materia = m.id_materia
        WHERE g.id_grupo = NEW.id_grupo
        FOR UPDATE OF g;

        IF v_cupo_ocu >= v_cupo_max THEN
            RAISE EXCEPTION 'Cupo agotado en el grupo seleccionado.';
        END IF;

        v_oportunidad := fn_evaluar_oportunidad_materia(v_num_control, v_id_materia);

        IF v_oportunidad = 'YA_ACREDITADA' THEN
            RAISE EXCEPTION 'La materia ya fue acreditada previamente en el cárdex.';
        ELSIF v_oportunidad = 'BAJA_POR_ESPECIAL' THEN
            RAISE EXCEPTION 'El alumno ya agotó su curso especial para esta materia.';
        END IF;

        NEW.tipo_curso := v_oportunidad;

        IF v_oportunidad = 'ESPECIAL' AND (v_creditos_actuales + v_creditos_materia) > 22 THEN
            RAISE EXCEPTION 'Al inscribir curso ESPECIAL, la carga máxima permitida es de 22 créditos.';
        ELSIF (v_creditos_actuales + v_creditos_materia) > v_creditos_maximos THEN
            RAISE EXCEPTION 'Se excede el límite máximo de % créditos permitidos.', v_creditos_maximos;
        END IF;

        UPDATE grupos SET cupo_ocupado = cupo_ocupado + 1 WHERE id_grupo = NEW.id_grupo;
        UPDATE inscripciones 
        SET creditos_seleccionados = creditos_seleccionados + v_creditos_materia 
        WHERE id_inscripcion = NEW.id_inscripcion;

        RETURN NEW;

    ELSIF TG_OP = 'DELETE' THEN
        SELECT m.creditos INTO v_creditos_materia
        FROM grupos g JOIN materias m ON g.id_materia = m.id_materia
        WHERE g.id_grupo = OLD.id_grupo;

        UPDATE grupos SET cupo_ocupado = GREATEST(0, cupo_ocupado - 1) WHERE id_grupo = OLD.id_grupo;
        UPDATE inscripciones 
        SET creditos_seleccionados = GREATEST(0, creditos_seleccionados - v_creditos_materia)
        WHERE id_inscripcion = OLD.id_inscripcion;

        RETURN OLD;
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_detalle_inscripcion_concurrencia
BEFORE INSERT OR DELETE ON detalle_inscripcion
FOR EACH ROW EXECUTE FUNCTION trg_fn_control_carga_academica();

CREATE OR REPLACE FUNCTION trg_fn_auditoria_general()
RETURNS TRIGGER AS $$
DECLARE
    v_reg_id TEXT;
BEGIN
    IF TG_OP = 'INSERT' THEN
        v_reg_id := COALESCE(to_jsonb(NEW)->>'id_cita', to_jsonb(NEW)->>'id_inscripcion', to_jsonb(NEW)->>'numero_control', 'N/A');
        INSERT INTO bitacora_auditoria(tabla_afectada, operacion, registro_id, datos_nuevos)
        VALUES (TG_TABLE_NAME, TG_OP, v_reg_id, to_jsonb(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        v_reg_id := COALESCE(to_jsonb(NEW)->>'id_cita', to_jsonb(NEW)->>'id_inscripcion', to_jsonb(NEW)->>'numero_control', 'N/A');
        INSERT INTO bitacora_auditoria(tabla_afectada, operacion, registro_id, datos_anteriores, datos_nuevos)
        VALUES (TG_TABLE_NAME, TG_OP, v_reg_id, to_jsonb(OLD), to_jsonb(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        v_reg_id := COALESCE(to_jsonb(OLD)->>'id_cita', to_jsonb(OLD)->>'id_inscripcion', to_jsonb(OLD)->>'numero_control', 'N/A');
        INSERT INTO bitacora_auditoria(tabla_afectada, operacion, registro_id, datos_anteriores)
        VALUES (TG_TABLE_NAME, TG_OP, v_reg_id, to_jsonb(OLD));
        RETURN OLD;
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_citas AFTER INSERT OR UPDATE OR DELETE ON citas_reinscripcion
FOR EACH ROW EXECUTE FUNCTION trg_fn_auditoria_general();

CREATE TRIGGER trg_audit_inscripciones AFTER INSERT OR UPDATE OR DELETE ON inscripciones
FOR EACH ROW EXECUTE FUNCTION trg_fn_auditoria_general();

CREATE TRIGGER trg_audit_grupos AFTER UPDATE OF cupo_maximo, estatus ON grupos
FOR EACH ROW EXECUTE FUNCTION trg_fn_auditoria_general();