INSERT INTO reinscripcion.cita (alumno, periodo, inicio, creditos_min, creditos_max)
VALUES ('alumno-demostracion', 'DEMO', clock_timestamp() - interval '20 minutes', 10, 20)
ON CONFLICT (alumno, periodo) DO NOTHING;

WITH oferta(clave, nombre, creditos, cupo) AS (
    VALUES ('SC-01', 'Bases de datos', 5, 28),
           ('SC-02', 'Cómputo en la nube', 5, 24),
           ('SC-03', 'Ingeniería de software', 5, 30),
           ('SC-04', 'Redes de computadoras', 5, 18),
           ('SC-05', 'Seguridad informática', 5, 22),
           ('SC-06', 'Taller de investigación', 5, 16)
), faltantes AS (
    SELECT o.* FROM oferta o
    WHERE NOT EXISTS (
        SELECT 1 FROM reinscripcion.grupo g WHERE g.periodo = 'DEMO' AND g.clave = o.clave
    )
), materias AS (
    INSERT INTO reinscripcion.materia (nombre, creditos)
    SELECT nombre, creditos FROM faltantes
    RETURNING id, nombre
)
INSERT INTO reinscripcion.grupo (periodo, materia_id, clave, cupo)
SELECT 'DEMO', m.id, f.clave, f.cupo
FROM materias m JOIN faltantes f USING (nombre);

-- Grupos paralelos de algunas materias. SC-14 no tiene cupo.
WITH paralelos(base, clave, cupo) AS (
    VALUES ('SC-01', 'SC-11', 20),
           ('SC-03', 'SC-13', 25),
           ('SC-04', 'SC-14', 0)
)
INSERT INTO reinscripcion.grupo (periodo, materia_id, clave, cupo)
SELECT 'DEMO', b.materia_id, p.clave, p.cupo
FROM paralelos p JOIN reinscripcion.grupo b ON b.periodo = 'DEMO' AND b.clave = p.base
ON CONFLICT (periodo, materia_id, clave) DO NOTHING;

-- Horarios. SC-03 se cruza con SC-01 el lunes de 8 a 9.
WITH horarios(clave, dia, inicio, fin, aula) AS (
    VALUES ('SC-01', 1, '07:00', '09:00', 'D34'), ('SC-01', 3, '07:00', '09:00', 'D34'), ('SC-01', 5, '07:00', '08:00', 'D34'),
           ('SC-11', 2, '13:00', '15:00', 'D35'), ('SC-11', 4, '13:00', '15:00', 'D35'), ('SC-11', 5, '13:00', '14:00', 'D35'),
           ('SC-02', 2, '09:00', '11:00', 'LC1'), ('SC-02', 4, '09:00', '11:00', 'LC1'), ('SC-02', 5, '09:00', '10:00', 'LC1'),
           ('SC-03', 1, '08:00', '10:00', 'D21'), ('SC-03', 3, '11:00', '13:00', 'D21'), ('SC-03', 5, '11:00', '12:00', 'D21'),
           ('SC-13', 1, '15:00', '17:00', 'D22'), ('SC-13', 3, '15:00', '17:00', 'D22'), ('SC-13', 5, '15:00', '16:00', 'D22'),
           ('SC-04', 1, '11:00', '13:00', 'LR'),  ('SC-04', 3, '09:00', '11:00', 'LR'),  ('SC-04', 4, '11:00', '12:00', 'LR'),
           ('SC-14', 2, '07:00', '09:00', 'LR'),  ('SC-14', 4, '07:00', '09:00', 'LR'),  ('SC-14', 5, '08:00', '09:00', 'LR'),
           ('SC-05', 2, '11:00', '13:00', 'D33'), ('SC-05', 4, '15:00', '17:00', 'D33'), ('SC-05', 5, '10:00', '11:00', 'D33'),
           ('SC-06', 1, '17:00', '19:00', 'Q1'),  ('SC-06', 3, '17:00', '19:00', 'Q1'),  ('SC-06', 4, '17:00', '18:00', 'Q1')
)
INSERT INTO reinscripcion.horario (grupo_id, dia, hora_inicio, hora_fin, aula)
SELECT g.id, h.dia, h.inicio::time, h.fin::time, h.aula
FROM horarios h JOIN reinscripcion.grupo g ON g.periodo = 'DEMO' AND g.clave = h.clave
ON CONFLICT (grupo_id, dia) DO NOTHING;
