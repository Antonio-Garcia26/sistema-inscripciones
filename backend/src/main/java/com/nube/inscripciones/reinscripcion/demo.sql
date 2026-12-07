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
-- El bloque B de cada semestre tiene pocos lugares y el C de 7° está lleno.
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
SELECT 'DEMO' || r.semestre, m.id, r.semestre || t.letra,
       CASE WHEN r.semestre = 7 AND t.letra = 'C' THEN 0 ELSE t.cupo END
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

-- 5. Una cita de la cuenta de demostración en cada periodo, con los créditos de su semestre
--    (la ventana queda cerrada hasta "Iniciar práctica").
INSERT INTO reinscripcion.cita (alumno, periodo, inicio, creditos_min, creditos_max, semestre)
SELECT 'alumno-demostracion', 'DEMO' || semestre, clock_timestamp() - interval '20 minutes',
       sum(creditos), sum(creditos), semestre
FROM demo_reticula GROUP BY semestre
ON CONFLICT (alumno, periodo) DO UPDATE
SET inicio = EXCLUDED.inicio, creditos_min = EXCLUDED.creditos_min, creditos_max = EXCLUDED.creditos_max,
    semestre = EXCLUDED.semestre, finalizada_en = NULL;
