SET client_encoding TO 'UTF8';

BEGIN;

INSERT INTO usuarios (username, password_hash, rol, numero_control, nombre_completo, activo)
VALUES
    ('22280101', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280101', 'Ana Sofía Martínez López', TRUE),
    ('22280102', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280102', 'Luis Fernando Hernández Gómez', TRUE),
    ('22280103', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280103', 'Diego Torres Vega', TRUE),
    ('22280104', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280104', 'Carlos Mendoza Rivas', TRUE),
    ('22280105', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280105', 'Brenda Romero Castro', TRUE),
    ('22280106', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280106', 'Valeria Morales Sánchez', TRUE),
    ('22280107', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280107', 'Javier Ortiz Delgado', TRUE),
    ('22280108', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280108', 'Montserrat Domínguez Cruz', TRUE),
    ('22280109', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280109', 'Rodrigo Nava Salgado', TRUE),
    ('22280110', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280110', 'Alejandro Ruiz Peñaloza', TRUE),
    ('22280111', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280111', 'Mariana Vázquez Silva', TRUE),
    ('22280112', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280112', 'Esteban Pérez García', TRUE),
    ('22280113', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280113', 'Daniela Flores Reyes', TRUE),
    ('22280114', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280114', 'Héctor Guadarrama León', TRUE),
    ('22280115', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280115', 'Fabiola Castillo Nieto', TRUE),
    ('22280116', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280116', 'Jorge Soto Mejía', TRUE),
    ('22280117', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280117', 'Paola Albarrán Cruz', TRUE),
    ('22280118', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280118', 'Ricardo Lara Benítez', TRUE),
    ('22280119', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280119', 'Carmen Pineda Sánchez', TRUE),
    ('22280120', crypt('Demo1234!', gen_salt('bf', 10)), 'ALUMNO', '22280120', 'Adrián Gil Estrada', TRUE),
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