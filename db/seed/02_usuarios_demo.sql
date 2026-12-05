SET client_encoding TO 'UTF8';

BEGIN;

INSERT INTO usuarios (username, password_hash, rol, numero_control, nombre_completo, activo)
VALUES
    ('22280101', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280101', NULL, TRUE),
    ('22280102', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280102', NULL, TRUE),
    ('22280103', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280103', NULL, TRUE),
    ('coordinacion@toluca.tecnm.mx', crypt('Demo1234!', gen_salt('bf', 10)), 'COORDINADOR', NULL, 'Coordinación Académica', TRUE),
    ('finanzas@toluca.tecnm.mx', crypt('Demo1234!', gen_salt('bf', 10)), 'FINANZAS', NULL, 'Recursos Financieros', TRUE),
    ('admin@toluca.tecnm.mx', crypt('Demo1234!', gen_salt('bf', 10)), 'ADMIN', NULL, 'Administrador', TRUE)
ON CONFLICT (username) DO UPDATE
SET password_hash   = EXCLUDED.password_hash,
    rol             = EXCLUDED.rol,
    numero_control  = EXCLUDED.numero_control,
    nombre_completo = EXCLUDED.nombre_completo,
    activo          = TRUE;

COMMIT;