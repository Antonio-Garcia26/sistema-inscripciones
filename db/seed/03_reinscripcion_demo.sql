-- Datos ficticios de los periodos de práctica DEMO6, DEMO7 y DEMO8 (uno por semestre).
-- Se puede ejecutar varias veces: cada vez deja los periodos como nuevos.
-- Las materias siguen la retícula de Ingeniería en Sistemas Computacionales.

-- 1. Limpia los periodos de práctica anteriores (también el antiguo DEMO).
DELETE FROM reinscripcion.seleccion s
USING reinscripcion.grupo g
WHERE g.id = s.grupo_id AND g.periodo ~ '^DEMO[0-9]*$';

DELETE FROM reinscripcion.cita c
WHERE c.periodo = 'DEMO' AND c.alumno = 'alumno-demostracion'
  AND NOT EXISTS (SELECT 1 FROM reinscripcion.seleccion s WHERE s.cita_id = c.id);

DELETE FROM reinscripcion.bloque WHERE periodo ~ '^DEMO[0-9]*$';

WITH borrados AS (
    DELETE FROM reinscripcion.grupo WHERE periodo ~ '^DEMO[0-9]*$' RETURNING materia_id
)
DELETE FROM reinscripcion.materia m
WHERE m.id IN (SELECT materia_id FROM borrados)
  AND NOT EXISTS (SELECT 1 FROM reinscripcion.grupo g WHERE g.materia_id = m.id AND g.periodo !~ '^DEMO[0-9]*$')
  AND NOT EXISTS (SELECT 1 FROM reinscripcion.historial h WHERE h.materia_id = m.id);

-- 2. Materias por semestre. "orden" es la hora que ocupa cada materia dentro del turno.
DROP TABLE IF EXISTS demo_reticula, demo_turno;
CREATE TEMP TABLE demo_reticula (semestre int, orden int, clave text, nombre text, creditos int);
INSERT INTO demo_reticula VALUES
    (6, 1, 'SCC-1012', 'Inteligencia Artificial', 4),
    (6, 2, 'SCC-1014', 'Lenguajes de Interfaz', 4),
    (6, 3, 'SCD-1015', 'Lenguajes y Autómatas I', 5),
    (6, 4, 'SCD-1021', 'Redes de Computadoras', 5),
    (6, 5, 'SCD-1011', 'Ingeniería de Software', 5),
    (6, 6, 'SCB-1001', 'Administración de Bases de Datos', 5),
    (7, 1, 'ACA-0909', 'Taller de Investigación I', 4),
    (7, 2, 'AEC-1061', 'Sistemas Operativos', 4),
    (7, 3, 'SCC-1023', 'Sistemas Programables', 4),
    (7, 4, 'SCD-1016', 'Lenguajes y Autómatas II', 5),
    (7, 5, 'SCD-1004', 'Conmutación y Enrutamiento de Redes de Datos', 5),
    (7, 6, 'SCG-1009', 'Gestión de Proyectos de Software', 6),
    (8, 1, 'ACA-0910', 'Taller de Investigación II', 4),
    (8, 2, 'SCA-1002', 'Administración de Redes', 4),
    (8, 3, 'SCA-1026', 'Taller de Sistemas Operativos', 4),
    (8, 4, 'AEB-1055', 'Programación Web', 5),
    (8, 5, 'TEF-2301', 'Base de Datos NoSQL', 5),
    (8, 6, 'TED-2302', 'Tópicos de Desarrollo de Sistemas', 5);

-- Bloques de cada periodo: turno, hora de entrada, edificio y cupo.
-- El bloque B de cada semestre tiene pocos lugares.
CREATE TEMP TABLE demo_turno (letra text, nombre text, entrada int, edificio text, cupo int);
INSERT INTO demo_turno VALUES
    ('A', 'Matutino', 7, 'D', 30),
    ('B', 'Mixto', 10, 'E', 3),
    ('C', 'Vespertino', 14, 'F', 25);

INSERT INTO reinscripcion.materia (nombre, creditos)
SELECT nombre, creditos FROM demo_reticula;

INSERT INTO reinscripcion.bloque (periodo, clave, nombre, semestre)
SELECT 'DEMO' || r.semestre, r.semestre || t.letra, t.nombre, r.semestre
FROM (SELECT DISTINCT semestre FROM demo_reticula) r CROSS JOIN demo_turno t;

-- 3. Un grupo de cada materia por bloque (el grupo se llama como el bloque, p. ej. 7A).
INSERT INTO reinscripcion.grupo (periodo, materia_id, clave, cupo)
SELECT 'DEMO' || r.semestre, m.id, r.semestre || t.letra, t.cupo
FROM demo_reticula r
JOIN LATERAL (SELECT max(id) AS id FROM reinscripcion.materia WHERE nombre = r.nombre) m ON true
CROSS JOIN demo_turno t;

INSERT INTO reinscripcion.bloque_grupo (bloque_id, grupo_id)
SELECT b.id, g.id
FROM reinscripcion.bloque b
JOIN reinscripcion.grupo g ON g.periodo = b.periodo AND g.clave = b.clave
WHERE b.periodo ~ '^DEMO[0-9]+$';

-- 4. Horarios: cada materia ocupa la misma hora todos los días (1 hora por crédito).
--    Las de 4 créditos descansan un día; la de 6 créditos tiene 2 horas el lunes.
INSERT INTO reinscripcion.horario (grupo_id, dia, hora_inicio, hora_fin, aula)
SELECT g.id, d.dia,
       make_time(t.entrada + r.orden - 1, 0, 0),
       make_time(t.entrada + r.orden + CASE WHEN r.creditos = 6 AND d.dia = 1 THEN 1 ELSE 0 END, 0, 0),
       t.edificio || (r.semestre * 10 + r.orden)
FROM demo_reticula r
JOIN reinscripcion.materia m ON m.nombre = r.nombre
CROSS JOIN demo_turno t
JOIN reinscripcion.grupo g ON g.periodo = 'DEMO' || r.semestre AND g.materia_id = m.id AND g.clave = r.semestre || t.letra
CROSS JOIN generate_series(1, 5) AS d(dia)
WHERE r.creditos >= 5 OR d.dia <> (r.orden - 1) % 5 + 1;

-- 5. Citas de reinscripción escalonadas en slots oficiales de 20 minutos (DEMO7 - 7° semestre)
DELETE FROM reinscripcion.seleccion s
USING reinscripcion.cita c
WHERE c.id = s.cita_id AND c.periodo = 'DEMO7';

DELETE FROM reinscripcion.cita WHERE periodo = 'DEMO7';

INSERT INTO reinscripcion.cita (alumno, periodo, inicio, creditos_min, creditos_max, semestre, finalizada_en)
VALUES
    -- Alumno demostración genérico (Turno activo)
    ('alumno-demostracion', 'DEMO7', clock_timestamp() - interval '5 minutes', 28, 28, 7, NULL),

    -- 1. Ana Sofía Martínez López: TURNO EN CURSO (Activa, restan 15 min de su slot)
    ('22280101', 'DEMO7', clock_timestamp() - interval '5 minutes', 28, 28, 7, NULL),

    -- 2. Brenda Romero Castro: TURNO EN CURSO (Activa, compite por cupos en tiempo real)
    ('22280105', 'DEMO7', clock_timestamp() - interval '5 minutes', 28, 28, 7, NULL),

    -- 3. Luis Fernando Hernández Gómez: TURNO EN CURSO CON ADEUDO PENDIENTE ($2,850.00)
    ('22280102', 'DEMO7', clock_timestamp() - interval '5 minutes', 28, 28, 7, NULL),

    -- 4. Diego Torres Vega: TURNO PRÓXIMO HOY (Siguiente slot, en 20 minutos)
    ('22280103', 'DEMO7', clock_timestamp() + interval '20 minutes', 28, 28, 7, NULL),

    -- 5. Rodrigo Nava Salgado: TURNO PRÓXIMO HOY (Slot en 40 minutos)
    ('22280109', 'DEMO7', clock_timestamp() + interval '40 minutes', 28, 28, 7, NULL),

    -- 6. Valeria Morales Sánchez: TURNO MAÑANA (Programada para mañana a las 09:00 h)
    ('22280106', 'DEMO7', clock_timestamp() + interval '1 day', 28, 28, 7, NULL),

    -- 7. Carlos Mendoza Rivas: TURNO VENCIDO (Expiró hace 20 minutos - listo para Caso Crítico)
    ('22280104', 'DEMO7', clock_timestamp() - interval '40 minutes', 28, 28, 7, NULL),

    -- 8. Javier Ortiz Delgado: TURNO VENCIDO (Expiró en el primer turno hace 2 horas)
    ('22280107', 'DEMO7', clock_timestamp() - interval '2 hours', 28, 28, 7, NULL),

    -- 9. Montserrat Domínguez Cruz: REINSCRIPCIÓN COMPLETA (Ya finalizada en Bloque 7B)
    ('22280108', 'DEMO7', clock_timestamp() - interval '1 hour', 28, 28, 7, clock_timestamp() - interval '45 minutes'),

    -- 10. Alejandro Ruiz Peñaloza: REINSCRIPCIÓN COMPLETA (Ya finalizado en Bloque 7A)
    ('22280110', 'DEMO7', clock_timestamp() - interval '50 minutes', 28, 28, 7, clock_timestamp() - interval '35 minutes'),

    -- Población adicional distribuida a lo largo de los slots de 07:00 a 15:00
    ('22280111', 'DEMO7', clock_timestamp() + interval '1 hour', 28, 28, 7, NULL),
    ('22280112', 'DEMO7', clock_timestamp() + interval '1 hour 20 minutes', 28, 28, 7, NULL),
    ('22280113', 'DEMO7', clock_timestamp() + interval '1 hour 40 minutes', 28, 28, 7, NULL),
    ('22280114', 'DEMO7', clock_timestamp() + interval '2 hours', 28, 28, 7, NULL),
    ('22280115', 'DEMO7', clock_timestamp() + interval '1 day 20 minutes', 28, 28, 7, NULL),
    ('22280116', 'DEMO7', clock_timestamp() + interval '1 day 40 minutes', 28, 28, 7, NULL),
    ('22280117', 'DEMO7', clock_timestamp() + interval '1 day 1 hour', 28, 28, 7, NULL),
    ('22280118', 'DEMO7', clock_timestamp() - interval '2 hours 20 minutes', 28, 28, 7, NULL),
    ('22280119', 'DEMO7', clock_timestamp() - interval '2 hours 40 minutes', 28, 28, 7, NULL),
    ('22280120', 'DEMO7', clock_timestamp() - interval '3 hours', 28, 28, 7, NULL)
ON CONFLICT (alumno, periodo) DO UPDATE
SET inicio = EXCLUDED.inicio, creditos_min = EXCLUDED.creditos_min, creditos_max = EXCLUDED.creditos_max,
    semestre = EXCLUDED.semestre, finalizada_en = EXCLUDED.finalizada_en;

-- Citas de respaldo para semestres 6 y 8
INSERT INTO reinscripcion.cita (alumno, periodo, inicio, creditos_min, creditos_max, semestre)
VALUES
    ('alumno-demostracion', 'DEMO6', clock_timestamp(), 28, 28, 6),
    ('alumno-demostracion', 'DEMO8', clock_timestamp(), 27, 27, 8)
ON CONFLICT (alumno, periodo) DO UPDATE
SET inicio = EXCLUDED.inicio;

-- Registrar inscripciones previas de Montserrat (Bloque 7B) y Alejandro (Bloque 7A)
INSERT INTO reinscripcion.seleccion (cita_id, grupo_id)
SELECT c.id, bg.grupo_id
FROM reinscripcion.cita c
JOIN reinscripcion.bloque b ON b.periodo = c.periodo AND b.clave = '7B'
JOIN reinscripcion.bloque_grupo bg ON bg.bloque_id = b.id
WHERE c.alumno = '22280108' AND c.periodo = 'DEMO7'
ON CONFLICT DO NOTHING;

INSERT INTO reinscripcion.seleccion (cita_id, grupo_id)
SELECT c.id, bg.grupo_id
FROM reinscripcion.cita c
JOIN reinscripcion.bloque b ON b.periodo = c.periodo AND b.clave = '7A'
JOIN reinscripcion.bloque_grupo bg ON bg.bloque_id = b.id
WHERE c.alumno = '22280110' AND c.periodo = 'DEMO7'
ON CONFLICT DO NOTHING;

-- Sincronizar tabla institucional citas_reinscripcion
INSERT INTO citas_reinscripcion (id_periodo, numero_control, fecha_hora_inicio, fecha_hora_fin, creditos_minimos, creditos_maximos, estatus)
SELECT
    p.id_periodo,
    c.alumno,
    c.inicio,
    c.inicio + interval '20 minutes',
    c.creditos_min,
    c.creditos_max,
    CASE
        WHEN c.finalizada_en IS NOT NULL THEN 'CONCLUIDA'
        WHEN clock_timestamp() < c.inicio THEN 'PROGRAMADA'
        WHEN clock_timestamp() <= c.inicio + interval '20 minutes' THEN 'EN_CURSO'
        ELSE 'EXPIRADA'
    END
FROM reinscripcion.cita c
JOIN periodos p ON p.clave_periodo = '2026-2'
WHERE c.alumno ~ '^222801'
ON CONFLICT (id_periodo, numero_control) DO UPDATE
SET fecha_hora_inicio = EXCLUDED.fecha_hora_inicio,
    fecha_hora_fin    = EXCLUDED.fecha_hora_fin,
    estatus           = EXCLUDED.estatus;
