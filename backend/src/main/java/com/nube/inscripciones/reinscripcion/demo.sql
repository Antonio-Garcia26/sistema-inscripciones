-- Datos ficticios del periodo DEMO. Se puede ejecutar varias veces: cada vez deja el periodo como nuevo.

-- 1. Limpia el periodo DEMO anterior.
DELETE FROM reinscripcion.seleccion s
USING reinscripcion.grupo g
WHERE g.id = s.grupo_id AND g.periodo = 'DEMO';

DELETE FROM reinscripcion.bloque WHERE periodo = 'DEMO';

WITH borrados AS (
    DELETE FROM reinscripcion.grupo WHERE periodo = 'DEMO' RETURNING materia_id
)
DELETE FROM reinscripcion.materia m
WHERE m.id IN (SELECT materia_id FROM borrados)
  AND NOT EXISTS (SELECT 1 FROM reinscripcion.grupo g WHERE g.materia_id = m.id AND g.periodo <> 'DEMO')
  AND NOT EXISTS (SELECT 1 FROM reinscripcion.historial h WHERE h.materia_id = m.id);

-- 2. Cita de la cuenta de demostración (la ventana queda cerrada hasta "Iniciar práctica").
INSERT INTO reinscripcion.cita (alumno, periodo, inicio, creditos_min, creditos_max)
VALUES ('alumno-demostracion', 'DEMO', clock_timestamp() - interval '20 minutes', 20, 24)
ON CONFLICT (alumno, periodo) DO UPDATE
SET inicio = EXCLUDED.inicio, creditos_min = EXCLUDED.creditos_min,
    creditos_max = EXCLUDED.creditos_max, finalizada_en = NULL;

-- 3. Materias del semestre, un grupo de cada materia por bloque, y los bloques.
--    El bloque C tiene pocos lugares y el D está lleno.
WITH catalogo(codigo, nombre, creditos) AS (
    VALUES ('BD', 'Bases de datos', 5),
           ('CN', 'Cómputo en la nube', 5),
           ('IS', 'Ingeniería de software', 5),
           ('RC', 'Redes de computadoras', 5)
), bloques(clave, nombre, cupo) AS (
    VALUES ('A', 'Matutino', 30),
           ('B', 'Vespertino', 25),
           ('C', 'Mixto', 3),
           ('D', 'Nocturno', 0)
), materias AS (
    INSERT INTO reinscripcion.materia (nombre, creditos)
    SELECT nombre, creditos FROM catalogo
    RETURNING id, nombre
), grupos AS (
    INSERT INTO reinscripcion.grupo (periodo, materia_id, clave, cupo)
    SELECT 'DEMO', m.id, c.codigo || '-' || b.clave, b.cupo
    FROM catalogo c JOIN materias m USING (nombre) CROSS JOIN bloques b
    RETURNING id
)
INSERT INTO reinscripcion.bloque (periodo, clave, nombre)
SELECT 'DEMO', clave, nombre FROM bloques;

INSERT INTO reinscripcion.bloque_grupo (bloque_id, grupo_id)
SELECT b.id, g.id
FROM reinscripcion.bloque b
JOIN reinscripcion.grupo g ON g.periodo = 'DEMO' AND split_part(g.clave, '-', 2) = b.clave
WHERE b.periodo = 'DEMO';

-- 4. Horarios: cada materia tiene dos sesiones de 2 horas y una de 1 hora el viernes.
WITH plan(grupo, dias, hora_larga, hora_viernes, aula) AS (
    VALUES ('BD-A', '{1,3}', 7, 7, 'D34'),   ('CN-A', '{2,4}', 7, 8, 'LC1'),
           ('IS-A', '{1,3}', 9, 9, 'D21'),   ('RC-A', '{2,4}', 9, 10, 'LR'),
           ('BD-B', '{1,3}', 13, 13, 'D35'), ('CN-B', '{2,4}', 13, 14, 'LC2'),
           ('IS-B', '{1,3}', 15, 15, 'D22'), ('RC-B', '{2,4}', 15, 16, 'LR'),
           ('BD-C', '{1,3}', 11, 11, 'D33'), ('CN-C', '{2,4}', 11, 12, 'LC1'),
           ('IS-C', '{1,3}', 16, 16, 'D21'), ('RC-C', '{2,4}', 16, 17, 'LR'),
           ('BD-D', '{1,3}', 17, 17, 'D34'), ('CN-D', '{2,4}', 17, 18, 'LC2'),
           ('IS-D', '{1,3}', 19, 19, 'D22'), ('RC-D', '{2,4}', 19, 20, 'LR')
), sesiones AS (
    SELECT p.grupo, d AS dia, p.hora_larga AS inicio, p.hora_larga + 2 AS fin, p.aula
    FROM plan p CROSS JOIN unnest(p.dias::int[]) AS d
    UNION ALL
    SELECT p.grupo, 5, p.hora_viernes, p.hora_viernes + 1, p.aula FROM plan p
)
INSERT INTO reinscripcion.horario (grupo_id, dia, hora_inicio, hora_fin, aula)
SELECT g.id, s.dia, make_time(s.inicio, 0, 0), make_time(s.fin, 0, 0), s.aula
FROM sesiones s JOIN reinscripcion.grupo g ON g.periodo = 'DEMO' AND g.clave = s.grupo;
