-- ============================================================================
-- 01_seed_datos.sql - Datos de prueba integrales (Equipo 6 - Base de Datos)
-- ============================================================================

SET client_encoding TO 'UTF8';

BEGIN;

-- 1. PERIODOS ACADÉMICOS
INSERT INTO periodos (clave_periodo, nombre, fecha_inicio, fecha_fin, inicio_reinscripciones, fin_reinscripciones, estatus)
VALUES
    ('2026-1', 'Enero - Junio 2026', '2026-01-26', '2026-06-12', '2026-01-12 08:00:00', '2026-01-23 20:00:00', 'CERRADO'),
    ('2026-2', 'Agosto - Diciembre 2026', '2026-08-17', '2026-12-11', '2026-08-03 08:00:00', '2026-08-14 20:00:00', 'ACTIVO')
ON CONFLICT (clave_periodo) DO NOTHING;

-- 2. CARRERAS
INSERT INTO carreras (clave_oficial, nombre, siglas, creditos_totales, activa)
VALUES
    ('ISIC-2010-224', 'Ingeniería en Sistemas Computacionales', 'ISIC', 260, TRUE),
    ('ITIC-2010-225', 'Ingeniería en Tecnologías de la Información y Comunicaciones', 'ITIC', 260, TRUE),
    ('IIND-2010-227', 'Ingeniería Industrial', 'IIND', 260, TRUE),
    ('IMEC-2010-229', 'Ingeniería Mecatrónica', 'IMEC', 260, TRUE),
    ('IQUE-2010-231', 'Ingeniería Química', 'IQUE', 260, TRUE),
    ('IGEM-2010-228', 'Ingeniería en Gestión Empresarial', 'IGEM', 260, TRUE)
ON CONFLICT (clave_oficial) DO NOTHING;

-- 3. MATERIAS
INSERT INTO materias (clave_materia, nombre, creditos)
VALUES
    ('ACF-0901', 'Cálculo Diferencial', 5),
    ('AED-1285', 'Fundamentos de Programación', 5),
    ('ACC-0906', 'Fundamentos de Investigación', 4),
    ('ACF-0902', 'Cálculo Integral', 5),
    ('AED-1286', 'Programación Orientada a Objetos', 5),
    ('AEF-1041', 'Matemáticas Discretas', 5),
    ('ACF-0904', 'Cálculo Vectorial', 5),
    ('AED-1026', 'Estructura de Datos', 5),
    ('AEF-1031', 'Fundamentos de Base de Datos', 5),
    ('SCA-1025', 'Taller de Base de Datos', 4),
    ('SCD-1027', 'Tópicos Avanzados de Programación', 5)
ON CONFLICT (clave_materia) DO NOTHING;

-- 4. RETÍCULA (ISIC)
INSERT INTO reticula (id_carrera, id_materia, semestre_sugerido, es_especialidad)
SELECT c.id_carrera, m.id_materia, v.semestre, FALSE
FROM (VALUES
    ('ACF-0901', 1),
    ('AED-1285', 1),
    ('ACC-0906', 1),
    ('ACF-0902', 2),
    ('AED-1286', 2),
    ('AEF-1041', 2),
    ('ACF-0904', 3),
    ('AED-1026', 3),
    ('AEF-1031', 4),
    ('SCA-1025', 5),
    ('SCD-1027', 4)
) AS v(clave, semestre)
JOIN carreras c ON c.siglas = 'ISIC'
JOIN materias m ON m.clave_materia = v.clave
ON CONFLICT (id_carrera, id_materia) DO NOTHING;

-- 5. SERIACIÓN DE MATERIAS (ISIC)
INSERT INTO seriacion_materias (id_carrera, id_materia_objetivo, id_materia_requisito)
SELECT c.id_carrera, m_obj.id_materia, m_req.id_materia
FROM (VALUES
    ('ACF-0902', 'ACF-0901'), -- Cálculo Integral requiere Cálculo Diferencial
    ('ACF-0904', 'ACF-0902'), -- Cálculo Vectorial requiere Cálculo Integral
    ('AED-1286', 'AED-1285'), -- POO requiere Fundamentos de Programación
    ('AED-1026', 'AED-1286'), -- Estructura de Datos requiere POO
    ('SCD-1027', 'AED-1026'), -- Tópicos Avanzados requiere Estructura de Datos
    ('SCA-1025', 'AEF-1031')  -- Taller BD requiere Fundamentos BD
) AS s(obj, req)
JOIN carreras c ON c.siglas = 'ISIC'
JOIN materias m_obj ON m_obj.clave_materia = s.obj
JOIN materias m_req ON m_req.clave_materia = s.req
ON CONFLICT (id_carrera, id_materia_objetivo, id_materia_requisito) DO NOTHING;

-- 6. DOCENTES
INSERT INTO docentes (rfc, nombre_completo, correo_institucional, activo)
VALUES
    ('GOMJ800512H12', 'Dr. Juan Manuel Gómez Morales', 'jgomez@toluca.tecnm.mx', TRUE),
    ('PERL851103M45', 'M.C. Laura Patricia Pérez Ruiz', 'lperez@toluca.tecnm.mx', TRUE),
    ('SANC780219H89', 'Ing. Carlos Alberto Sánchez Ortega', 'csanchez@toluca.tecnm.mx', TRUE),
    ('RAMM900725M11', 'M.T.I. Mariana Ramírez Silva', 'mramirez@toluca.tecnm.mx', TRUE)
ON CONFLICT (rfc) DO NOTHING;

-- 7. AULAS
INSERT INTO aulas (edificio, salon, capacidad_maxima)
VALUES
    ('D', 'D-101', 35),
    ('D', 'D-102', 35),
    ('K', 'K-201', 30),
    ('L', 'LAB-1', 28)
ON CONFLICT (edificio, salon) DO NOTHING;

-- 8. BLOQUES HORARIOS
INSERT INTO bloques_horarios (hora_inicio, hora_fin, turno)
VALUES
    ('07:00:00', '09:00:00', 'MATUTINO'),
    ('09:00:00', '11:00:00', 'MATUTINO'),
    ('11:00:00', '13:00:00', 'MATUTINO'),
    ('13:00:00', '15:00:00', 'VESPERTINO'),
    ('15:00:00', '17:00:00', 'VESPERTINO')
ON CONFLICT (hora_inicio, hora_fin) DO NOTHING;

-- 9. GRUPOS Y HORARIOS PARA EL PERIODO ACTIVO (2026-2)
INSERT INTO grupos (id_periodo, id_materia, id_docente, clave_grupo, cupo_maximo, cupo_ocupado, estatus)
SELECT p.id_periodo, m.id_materia, d.id_docente, v.clave_grupo, v.cupo_max, v.cupo_ocu, 'ABIERTO'
FROM (VALUES
    ('ACF-0901', 'GOMJ800512H12', '1A', 35, 12),
    ('ACF-0902', 'GOMJ800512H12', '2A', 35, 18),
    ('ACF-0902', 'SANC780219H89', '2B', 35, 34), -- Casi lleno para probar límites
    ('AED-1286', 'PERL851103M45', '2A', 30, 15),
    ('AEF-1041', 'RAMM900725M11', '2A', 35, 10),
    ('AED-1026', 'PERL851103M45', '3A', 30, 20),
    ('AEF-1031', 'SANC780219H89', '4A', 30, 14)
) AS v(clave_mat, rfc_doc, clave_grupo, cupo_max, cupo_ocu)
JOIN periodos p ON p.clave_periodo = '2026-2'
JOIN materias m ON m.clave_materia = v.clave_mat
JOIN docentes d ON d.rfc = v.rfc_doc
ON CONFLICT (id_periodo, id_materia, clave_grupo) DO NOTHING;

-- Horarios de cada grupo (Lunes/Miércoles o Martes/Jueves)
INSERT INTO horarios_grupo (id_grupo, id_aula, id_bloque, dia_semana)
SELECT g.id_grupo, a.id_aula, b.id_bloque, v.dia
FROM (VALUES
    ('ACF-0901', '1A', 'D-101', '07:00:00', 1),
    ('ACF-0901', '1A', 'D-101', '07:00:00', 3),
    ('ACF-0902', '2A', 'D-101', '09:00:00', 1),
    ('ACF-0902', '2A', 'D-101', '09:00:00', 3),
    ('ACF-0902', '2B', 'D-102', '11:00:00', 2),
    ('ACF-0902', '2B', 'D-102', '11:00:00', 4),
    ('AED-1286', '2A', 'LAB-1', '09:00:00', 2),
    ('AED-1286', '2A', 'LAB-1', '09:00:00', 4),
    ('AEF-1041', '2A', 'K-201', '11:00:00', 1),
    ('AEF-1041', '2A', 'K-201', '11:00:00', 3),
    ('AED-1026', '3A', 'LAB-1', '13:00:00', 1),
    ('AED-1026', '3A', 'LAB-1', '13:00:00', 3),
    ('AEF-1031', '4A', 'K-201', '15:00:00', 2),
    ('AEF-1031', '4A', 'K-201', '15:00:00', 4)
) AS v(clave_mat, clave_grp, salon_cod, h_ini, dia)
JOIN periodos p ON p.clave_periodo = '2026-2'
JOIN materias m ON m.clave_materia = v.clave_mat
JOIN grupos g ON g.id_periodo = p.id_periodo AND g.id_materia = m.id_materia AND g.clave_grupo = v.clave_grp
JOIN aulas a ON a.salon = v.salon_cod
JOIN bloques_horarios b ON b.hora_inicio = v.h_ini::TIME
ON CONFLICT (id_grupo, dia_semana, id_bloque) DO NOTHING;

-- 10. ALUMNOS (Distribución oficial para evaluación)
INSERT INTO alumnos (
    numero_control, id_carrera, nombre, apellido_paterno, apellido_materno,
    correo_institucional, semestre_actual, promedio_general, promedio_periodo_anterior,
    creditos_acumulados, materias_reprobadas_pendientes, en_curso_especial, estatus_academico
)
SELECT
    v.nc, c.id_carrera, v.nom, v.ap, v.am,
    v.correo, v.sem, v.prom_g, v.prom_ant,
    v.cred, v.reprob, v.especial, 'VIGENTE'
FROM (VALUES
    -- 1. Turno Activo (Ahora): Regular sin adeudo, promedio sobresaliente
    ('22280101', 'Ana Sofía', 'Martínez', 'López', '22280101@toluca.tecnm.mx', 7, 95.07, 95.00, 192, 0, FALSE, 'ISIC'),
    -- 2. Turno Activo (Ahora): Concurrencia de cupos
    ('22280105', 'Brenda', 'Romero', 'Castro', '22280105@toluca.tecnm.mx', 7, 94.80, 93.50, 192, 0, FALSE, 'ISIC'),
    -- 3. Turno Activo (Ahora): Con adeudo financiero pendiente ($2,850)
    ('22280102', 'Luis Fernando', 'Hernández', 'Gómez', '22280102@toluca.tecnm.mx', 7, 88.00, 88.50, 186, 0, FALSE, 'IIND'),
    -- 4. Turno Próximo (Hoy en 20 minutos): Regular en espera
    ('22280103', 'Diego', 'Torres', 'Vega', '22280103@toluca.tecnm.mx', 7, 85.50, 84.00, 182, 0, FALSE, 'ISIC'),
    -- 5. Turno Próximo (Hoy en 40 minutos)
    ('22280109', 'Rodrigo', 'Nava', 'Salgado', '22280109@toluca.tecnm.mx', 7, 83.20, 82.50, 178, 0, FALSE, 'IGEM'),
    -- 6. Turno Futuro (Mañana a las 09:00 h)
    ('22280106', 'Valeria', 'Morales', 'Sánchez', '22280106@toluca.tecnm.mx', 7, 81.40, 80.00, 175, 0, FALSE, 'IMEC'),
    -- 7. Turno Vencido (Expiró hace 20 minutos): Rezago para caso crítico
    ('22280104', 'Carlos', 'Mendoza', 'Rivas', '22280104@toluca.tecnm.mx', 7, 76.20, 74.00, 168, 1, FALSE, 'ISIC'),
    -- 8. Turno Vencido (Expiró hoy a las 07:40 h)
    ('22280107', 'Javier', 'Ortiz', 'Delgado', '22280107@toluca.tecnm.mx', 7, 72.80, 71.00, 162, 1, FALSE, 'IQUE'),
    -- 9. Reinscripción Finalizada (Ya inscrita): Carga confirmada Bloque 7B
    ('22280108', 'Montserrat', 'Domínguez', 'Cruz', '22280108@toluca.tecnm.mx', 7, 91.40, 92.00, 220, 0, FALSE, 'ISIC'),
    -- 10. Reinscripción Finalizada (Ya inscrito): Carga confirmada Bloque 7A
    ('22280110', 'Alejandro', 'Ruiz', 'Peñaloza', '22280110@toluca.tecnm.mx', 7, 90.10, 89.50, 220, 0, FALSE, 'IIND'),

    -- Población de alumnos cubriendo todos los semestres (1° al 9°) y carreras
    ('22280111', 'Mariana', 'Vázquez', 'Silva', '22280111@toluca.tecnm.mx', 1, 91.20, 90.00, 26, 0, FALSE, 'ISIC'),
    ('22280113', 'Daniela', 'Flores', 'Reyes', '22280113@toluca.tecnm.mx', 2, 88.50, 87.00, 54, 0, FALSE, 'IIND'),
    ('22280114', 'Héctor', 'Guadarrama', 'León', '22280114@toluca.tecnm.mx', 3, 86.30, 85.00, 80, 0, FALSE, 'IMEC'),
    ('22280115', 'Fabiola', 'Castillo', 'Nieto', '22280115@toluca.tecnm.mx', 4, 85.80, 84.50, 108, 0, FALSE, 'IQUE'),
    ('22280116', 'Jorge', 'Soto', 'Mejía', '22280116@toluca.tecnm.mx', 5, 87.10, 86.00, 136, 0, FALSE, 'IGEM'),
    ('22280117', 'Paola', 'Albarrán', 'Cruz', '22280117@toluca.tecnm.mx', 6, 89.20, 88.50, 164, 0, FALSE, 'ISIC'),
    ('22280112', 'Esteban', 'Pérez', 'García', '22280112@toluca.tecnm.mx', 7, 87.60, 86.50, 180, 0, FALSE, 'ITIC'),
    ('22280118', 'Ricardo', 'Lara', 'Benítez', '22280118@toluca.tecnm.mx', 8, 86.90, 85.00, 215, 0, FALSE, 'ITIC'),
    ('22280120', 'Adrián', 'Gil', 'Estrada', '22280120@toluca.tecnm.mx', 8, 79.10, 78.00, 210, 1, FALSE, 'IMEC'),
    ('22280119', 'Carmen', 'Pineda', 'Sánchez', '22280119@toluca.tecnm.mx', 9, 93.40, 92.50, 240, 0, FALSE, 'IIND')
) AS v(nc, nom, ap, am, correo, sem, prom_g, prom_ant, cred, reprob, especial, sigla_carr)
JOIN carreras c ON c.siglas = v.sigla_carr
ON CONFLICT (numero_control) DO UPDATE SET
    nombre = EXCLUDED.nombre,
    apellido_paterno = EXCLUDED.apellido_paterno,
    apellido_materno = EXCLUDED.apellido_materno,
    correo_institucional = EXCLUDED.correo_institucional,
    promedio_general = EXCLUDED.promedio_general;

-- 11. KÁRDEX HISTÓRICO (Periodo cerrado 2026-1)
INSERT INTO cardex (numero_control, id_materia, id_periodo, calificacion, oportunidad)
SELECT v.nc, m.id_materia, p.id_periodo, v.calif, v.oport
FROM (VALUES
    -- Ana Sofía aprobó todo 1er semestre
    ('22280101', 'ACF-0901', 95, 'ORDINARIO'),
    ('22280101', 'AED-1285', 96, 'ORDINARIO'),
    ('22280101', 'ACC-0906', 94, 'ORDINARIO'),
    -- Luis Fernando aprobó 1er y 2do semestre
    ('22280102', 'ACF-0901', 85, 'ORDINARIO'),
    ('22280102', 'AED-1285', 90, 'ORDINARIO'),
    ('22280102', 'ACF-0902', 84, 'ORDINARIO'),
    ('22280102', 'AED-1286', 89, 'ORDINARIO'),
    -- Diego aprobó Fundamentos pero reprobó Cálculo Diferencial
    ('22280103', 'ACF-0901', 55, 'ORDINARIO'),
    ('22280103', 'AED-1285', 82, 'ORDINARIO'),
    ('22280103', 'ACC-0906', 88, 'ORDINARIO')
) AS v(nc, clave_mat, calif, oport)
JOIN materias m ON m.clave_materia = v.clave_mat
JOIN periodos p ON p.clave_periodo = '2026-1'
ON CONFLICT (numero_control, id_materia, id_periodo) DO NOTHING;

-- 12. ADEUDO DE PRUEBA PARA EL ALUMNO 22280102 (Para Equipos 3 y 5)
INSERT INTO adeudos (numero_control, area_origen, concepto, monto, pagado)
SELECT '22280102', 'RECURSOS_FINANCIEROS', 'Cuota de Reinscripción Semestral 2026-2', 2850.00, FALSE
WHERE NOT EXISTS (
    SELECT 1 FROM adeudos a
    WHERE a.numero_control = '22280102'
      AND a.concepto = 'Cuota de Reinscripción Semestral 2026-2'
);

-- 13. ASIGNACIÓN AUTOMÁTICA DE CITAS DE REINSCRIPCIÓN PARA 2026-2
DO $$
DECLARE
    v_id_periodo INT;
BEGIN
    SELECT id_periodo INTO v_id_periodo FROM periodos WHERE clave_periodo = '2026-2';
    IF v_id_periodo IS NOT NULL THEN
        CALL sp_asignar_citas_periodo(v_id_periodo, '2026-08-03 08:00:00'::TIMESTAMP, 10);
    END IF;
END $$;

COMMIT;