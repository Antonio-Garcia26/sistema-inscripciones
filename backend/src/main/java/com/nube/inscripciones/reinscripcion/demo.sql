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
