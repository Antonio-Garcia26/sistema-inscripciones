-- ============================================================================
-- OFERTA ACADÉMICA OFICIAL Y CITAS DE REINSCRIPCIÓN POR BLOQUES (TECNM - TOLUCA)
-- Periodo Escolar: 2026-2 (Calendario de 2 Días con Slots de 20 minutos)
-- Cobertura completa: 6 Carreras (ISIC, IIND, IMEC, ITIC, IQUE, IGEM) x Semestres 1 al 9
-- ============================================================================

ALTER TABLE reinscripcion.bloque ADD COLUMN IF NOT EXISTS carrera text;

-- 1. Limpieza de periodos anteriores
DELETE FROM reinscripcion.seleccion;
DELETE FROM reinscripcion.horario;
DELETE FROM reinscripcion.bloque_grupo;
DELETE FROM reinscripcion.bloque;
DELETE FROM reinscripcion.grupo;
DELETE FROM reinscripcion.cita;

-- 2. Definición de la retícula por Carrera y Semestre
DROP TABLE IF EXISTS demo_reticula, demo_turno;
CREATE TEMP TABLE demo_reticula (carrera text, semestre int, orden int, clave text, nombre text, creditos int);

INSERT INTO demo_reticula VALUES
    -- =================== ISIC: ING. EN SISTEMAS COMPUTACIONALES ===================
    ('ISIC', 1, 1, 'ACF-0901', 'Cálculo Diferencial', 5),
    ('ISIC', 1, 2, 'AED-1285', 'Fundamentos de Programación', 5),
    ('ISIC', 1, 3, 'ACA-0907', 'Taller de Ética', 4),
    ('ISIC', 1, 4, 'AEF-1041', 'Matemáticas Discretas', 5),
    ('ISIC', 1, 5, 'ACC-0906', 'Fundamentos de Investigación', 4),
    ('ISIC', 1, 6, 'SCH-1024', 'Taller de Administración', 4),

    ('ISIC', 2, 1, 'ACF-0902', 'Cálculo Integral', 5),
    ('ISIC', 2, 2, 'AED-1286', 'Programación Orientada a Objetos', 5),
    ('ISIC', 2, 3, 'AEC-1008', 'Contabilidad Financiera', 4),
    ('ISIC', 2, 4, 'AEC-1058', 'Química General', 4),
    ('ISIC', 2, 5, 'ACF-0903', 'Álgebra Lineal', 5),
    ('ISIC', 2, 6, 'AEE-1051', 'Probabilidad y Estadística', 5),

    ('ISIC', 3, 1, 'ACF-0904', 'Cálculo Vectorial', 5),
    ('ISIC', 3, 2, 'AED-1026', 'Estructura de Datos', 5),
    ('ISIC', 3, 3, 'SCC-1005', 'Cultura Empresarial', 4),
    ('ISIC', 3, 4, 'SCC-1017', 'Investigación de Operaciones', 4),
    ('ISIC', 3, 5, 'SCD-1022', 'Sistemas Electrónicos para Informática', 5),
    ('ISIC', 3, 6, 'ACF-0905', 'Física General', 5),

    ('ISIC', 4, 1, 'ACF-0905', 'Ecuaciones Diferenciales', 5),
    ('ISIC', 4, 2, 'SCC-1017', 'Métodos Numéricos', 4),
    ('ISIC', 4, 3, 'SCD-1027', 'Tópicos Avanzados de Programación', 5),
    ('ISIC', 4, 4, 'AEF-1031', 'Fundamentos de Base de Datos', 5),
    ('ISIC', 4, 5, 'SCD-1003', 'Arquitectura de Computadoras', 5),
    ('ISIC', 4, 6, 'SCC-1019', 'Principios Eléctricos y Aplicaciones Digitales', 4),

    ('ISIC', 5, 1, 'SCB-1001', 'Administración de Bases de Datos', 5),
    ('ISIC', 5, 2, 'SCD-1023', 'Simulación de Sistemas', 5),
    ('ISIC', 5, 3, 'SCC-1010', 'Graficación por Computadora', 4),
    ('ISIC', 5, 4, 'SCA-1026', 'Taller de Sistemas Operativos', 4),
    ('ISIC', 5, 5, 'SCD-1011', 'Fundamentos de Ingeniería de Software', 5),
    ('ISIC', 5, 6, 'SCD-1021', 'Redes de Computadoras', 5),

    ('ISIC', 6, 1, 'SCC-1012', 'Inteligencia Artificial', 4),
    ('ISIC', 6, 2, 'SCC-1014', 'Lenguajes de Interfaz', 4),
    ('ISIC', 6, 3, 'SCD-1015', 'Lenguajes y Autómatas I', 5),
    ('ISIC', 6, 4, 'SCD-1021', 'Redes de Computadoras Avanzadas', 5),
    ('ISIC', 6, 5, 'SCD-1011', 'Ingeniería de Software', 5),
    ('ISIC', 6, 6, 'ACA-0909', 'Taller de Investigación I', 4),

    ('ISIC', 7, 1, 'ACA-0909', 'Taller de Investigación I', 4),
    ('ISIC', 7, 2, 'AEC-1061', 'Sistemas Operativos', 4),
    ('ISIC', 7, 3, 'SCC-1023', 'Sistemas Programables', 4),
    ('ISIC', 7, 4, 'SCD-1016', 'Lenguajes y Autómatas II', 5),
    ('ISIC', 7, 5, 'SCD-1004', 'Conmutación y Enrutamiento en Redes', 5),
    ('ISIC', 7, 6, 'SCG-1009', 'Gestión de Proyectos de Software', 6),

    ('ISIC', 8, 1, 'ACA-0910', 'Taller de Investigación II', 4),
    ('ISIC', 8, 2, 'SCA-1002', 'Administración de Redes', 4),
    ('ISIC', 8, 3, 'AEB-1055', 'Programación Web', 5),
    ('ISIC', 8, 4, 'TEF-2301', 'Bases de Datos NoSQL y Distribuidas', 5),
    ('ISIC', 8, 5, 'TED-2302', 'Tópicos de Desarrollo de Sistemas', 5),
    ('ISIC', 8, 6, 'SCB-1004', 'Auditoría en Tecnologías de Información', 4),

    ('ISIC', 9, 1, 'RES-0001', 'Residencia Profesional', 10),
    ('ISIC', 9, 2, 'ESP-ISIC', 'Especialidad en Cómputo en la Nube y DevOps', 10),
    ('ISIC', 9, 3, 'ACT-0001', 'Actividades Complementarias y Servicio Social', 5),

    -- =================== IIND: INGENIERÍA INDUSTRIAL ===================
    ('IIND', 1, 1, 'ACF-0901', 'Cálculo Diferencial', 5),
    ('IIND', 1, 2, 'ACC-0906', 'Fundamentos de Investigación', 4),
    ('IIND', 1, 3, 'ACA-0907', 'Taller de Ética', 4),
    ('IIND', 1, 4, 'INC-1009', 'Dibujo Industrial', 4),
    ('IIND', 1, 5, 'INF-1024', 'Química Industrial', 4),
    ('IIND', 1, 6, 'INC-1021', 'Metrología y Normalización', 4),

    ('IIND', 2, 1, 'ACF-0902', 'Cálculo Integral', 5),
    ('IIND', 2, 2, 'ACF-0903', 'Álgebra Lineal', 5),
    ('IIND', 2, 3, 'AEE-1051', 'Probabilidad y Estadística', 5),
    ('IIND', 2, 4, 'INC-1013', 'Electricidad y Electrónica Industrial', 4),
    ('IIND', 2, 5, 'INC-1025', 'Propiedad de los Materiales', 4),
    ('IIND', 2, 6, 'ACA-0908', 'Taller de Liderazgo', 4),

    ('IIND', 3, 1, 'ACF-0904', 'Cálculo Vectorial', 5),
    ('IIND', 3, 2, 'INJ-1011', 'Estudio del Trabajo I', 5),
    ('IIND', 3, 3, 'INC-1030', 'Termodinámica Industrial', 4),
    ('IIND', 3, 4, 'INF-1017', 'Investigación de Operaciones I', 5),
    ('IIND', 3, 5, 'INC-1023', 'Procesos de Fabricación', 4),
    ('IIND', 3, 6, 'AEE-1052', 'Estadística Inferencial I', 5),

    ('IIND', 4, 1, 'ACF-0905', 'Ecuaciones Diferenciales', 5),
    ('IIND', 4, 2, 'INJ-1012', 'Estudio del Trabajo II', 5),
    ('IIND', 4, 3, 'INF-1007', 'Control Estadístico de la Calidad', 5),
    ('IIND', 4, 4, 'INF-1018', 'Investigación de Operaciones II', 5),
    ('IIND', 4, 5, 'INC-1014', 'Ergonomía Ocupacional', 4),
    ('IIND', 4, 6, 'INF-1002', 'Administración de Operaciones I', 5),

    ('IIND', 5, 1, 'INF-1003', 'Administración de Operaciones II', 5),
    ('IIND', 5, 2, 'INF-1015', 'Gestión de los Sistemas de Calidad', 5),
    ('IIND', 5, 3, 'INC-1016', 'Higiene y Seguridad Industrial', 4),
    ('IIND', 5, 4, 'INF-1019', 'Logística y Cadena de Suministro', 5),
    ('IIND', 5, 5, 'INF-1028', 'Simulación de Procesos', 5),
    ('IIND', 5, 6, 'ACA-0909', 'Taller de Investigación I', 4),

    ('IIND', 6, 1, 'INC-1017', 'Ingeniería de Sistemas', 4),
    ('IIND', 6, 2, 'INF-1022', 'Planeación y Diseño de Instalaciones', 5),
    ('IIND', 6, 3, 'INF-1013', 'Formulación y Evaluación de Proyectos', 5),
    ('IIND', 6, 4, 'INC-1027', 'Relaciones Industriales', 4),
    ('IIND', 6, 5, 'INF-1020', 'Manufactura Esbelta', 5),
    ('IIND', 6, 6, 'ACA-0910', 'Taller de Investigación II', 4),

    ('IIND', 7, 1, 'INF-1021', 'Planeación Financiera', 5),
    ('IIND', 7, 2, 'INF-1020', 'Logística y Cadena de Suministro Avanzada', 5),
    ('IIND', 7, 3, 'INF-1014', 'Ingeniería de Calidad y Six Sigma', 5),
    ('IIND', 7, 4, 'INF-1029', 'Simulación de Procesos Industriales', 5),
    ('IIND', 7, 5, 'ACA-0911', 'Taller de Titulación I', 4),
    ('IIND', 7, 6, 'ACD-0908', 'Desarrollo Sustentable', 4),

    ('IIND', 8, 1, 'INF-1025', 'Manufactura Avanzada 4.0', 5),
    ('IIND', 8, 2, 'INC-1028', 'Sistemas Integrados de Gestión', 4),
    ('IIND', 8, 3, 'INC-1005', 'Auditoría de Procesos y Operaciones', 4),
    ('IIND', 8, 4, 'INF-1026', 'Optimización de Cadena de Suministro', 5),
    ('IIND', 8, 5, 'INC-1029', 'Tópicos de Calidad y Productividad', 4),
    ('IIND', 8, 6, 'INC-1015', 'Gestión Energética y Ambiental', 4),

    ('IIND', 9, 1, 'RES-0001', 'Residencia Profesional Industrial', 10),
    ('IIND', 9, 2, 'ESP-IIND', 'Especialidad en Logística Global y Manufactura Esbelta', 10),
    ('IIND', 9, 3, 'ACT-0001', 'Servicio Social y Actividades Complementarias', 5),

    -- =================== IMEC: INGENIERÍA MECATRÓNICA ===================
    ('IMEC', 1, 1, 'ACF-0901', 'Cálculo Diferencial', 5),
    ('IMEC', 1, 2, 'ACC-0906', 'Fundamentos de Investigación', 4),
    ('IMEC', 1, 3, 'ACA-0907', 'Taller de Ética', 4),
    ('IMEC', 1, 4, 'MTF-1021', 'Química de Materiales', 4),
    ('IMEC', 1, 5, 'MTC-1010', 'Dibujo Asistido por Computadora', 4),
    ('IMEC', 1, 6, 'MTC-1019', 'Metrología Mecatrónica', 4),

    ('IMEC', 2, 1, 'ACF-0902', 'Cálculo Integral', 5),
    ('IMEC', 2, 2, 'ACF-0903', 'Álgebra Lineal', 5),
    ('IMEC', 2, 3, 'AEE-1051', 'Probabilidad y Estadística', 5),
    ('IMEC', 2, 4, 'MTC-1008', 'Ciencia e Ingeniería de Materiales', 4),
    ('IMEC', 2, 5, 'MTD-1022', 'Programación Avanzada en C++', 5),
    ('IMEC', 2, 6, 'MTC-1013', 'Estática', 4),

    ('IMEC', 3, 1, 'ACF-0904', 'Cálculo Vectorial', 5),
    ('IMEC', 3, 2, 'MTC-1011', 'Dinámica de Cuerpos Rígidos', 4),
    ('IMEC', 3, 3, 'MTF-1020', 'Mecánica de Materiales', 5),
    ('IMEC', 3, 4, 'MTC-1012', 'Electromagnetismo Aplicado', 4),
    ('IMEC', 3, 5, 'MTC-1023', 'Métodos Numéricos para Ingeniería', 4),
    ('IMEC', 3, 6, 'MTF-1005', 'Circuitos Eléctricos I', 5),

    ('IMEC', 4, 1, 'ACF-0905', 'Ecuaciones Diferenciales', 5),
    ('IMEC', 4, 2, 'MTF-1018', 'Máquinas Eléctricas', 5),
    ('IMEC', 4, 3, 'MTF-1002', 'Análisis de Circuitos Eléctricos', 5),
    ('IMEC', 4, 4, 'MTC-1017', 'Mecanismos y Síntesis Cinematica', 4),
    ('IMEC', 4, 5, 'MTF-1014', 'Electrónica Analógica', 5),
    ('IMEC', 4, 6, 'MTC-1027', 'Termofluidos', 4),

    ('IMEC', 5, 1, 'MTF-1015', 'Electrónica Digital', 5),
    ('IMEC', 5, 2, 'MTC-1009', 'Dinámica de Sistemas', 4),
    ('IMEC', 5, 3, 'MTC-1026', 'Sensores y Acondicionamiento de Señales', 4),
    ('IMEC', 5, 4, 'MTC-1016', 'Máquinas Hidráulicas', 4),
    ('IMEC', 5, 5, 'MTF-1016', 'Electrónica de Potencia', 5),
    ('IMEC', 5, 6, 'ACA-0909', 'Taller de Investigación I', 4),

    ('IMEC', 6, 1, 'MTF-1024', 'Microcontroladores y Sistemas Embebidos', 5),
    ('IMEC', 6, 2, 'MTF-1017', 'Instrumentación Industrial', 5),
    ('IMEC', 6, 3, 'MTF-1007', 'Control Clásico', 5),
    ('IMEC', 6, 4, 'MTF-1008', 'Diseño de Elementos Mecánicos', 5),
    ('IMEC', 6, 5, 'MTC-1006', 'Circuitos Hidráulicos y Neumáticos', 4),
    ('IMEC', 6, 6, 'ACA-0910', 'Taller de Investigación II', 4),

    ('IMEC', 7, 1, 'MTF-1006', 'Control Digital', 5),
    ('IMEC', 7, 2, 'MTF-1025', 'Robótica Industrial y Cinemática', 5),
    ('IMEC', 7, 3, 'MTF-1004', 'Automatización de Procesos', 5),
    ('IMEC', 7, 4, 'MTC-1007', 'Controladores Lógicos Programables (PLC)', 4),
    ('IMEC', 7, 5, 'MTC-1018', 'Mantenimiento Predictivo Mecatrónico', 4),
    ('IMEC', 7, 6, 'ACD-0908', 'Desarrollo Sustentable', 4),

    ('IMEC', 8, 1, 'MTF-1028', 'Sistemas Mecatrónicos Integrados', 5),
    ('IMEC', 8, 2, 'MTC-1028', 'Visión Artificial para Robótica', 4),
    ('IMEC', 8, 3, 'MTF-1027', 'Redes Industriales y SCADA', 5),
    ('IMEC', 8, 4, 'MTF-1029', 'Tópicos Avanzados de Robótica Móvil', 5),
    ('IMEC', 8, 5, 'MTC-1020', 'Proyecto Integrador Mecatrónico', 4),
    ('IMEC', 8, 6, 'INC-1015', 'Gestión de la Calidad y Productividad', 4),

    ('IMEC', 9, 1, 'RES-0001', 'Residencia Profesional Mecatrónica', 10),
    ('IMEC', 9, 2, 'ESP-IMEC', 'Especialidad en Automatización Inteligente y Robótica', 10),
    ('IMEC', 9, 3, 'ACT-0001', 'Servicio Social y Actividades Complementarias', 5),

    -- =================== ITIC: ING. EN TECNOLOGÍAS DE LA INFORMACIÓN ===================
    ('ITIC', 1, 1, 'ACF-0901', 'Cálculo Diferencial', 5),
    ('ITIC', 1, 2, 'AED-1285', 'Fundamentos de Programación', 5),
    ('ITIC', 1, 3, 'ACA-0907', 'Taller de Ética', 4),
    ('ITIC', 1, 4, 'AEF-1041', 'Matemáticas Discretas', 5),
    ('ITIC', 1, 5, 'ACC-0906', 'Fundamentos de Investigación', 4),
    ('ITIC', 1, 6, 'TIC-1016', 'Introducción a las TICs', 4),

    ('ITIC', 2, 1, 'ACF-0902', 'Cálculo Integral', 5),
    ('ITIC', 2, 2, 'AED-1286', 'Programación Orientada a Objetos', 5),
    ('ITIC', 2, 3, 'ACF-0903', 'Álgebra Lineal', 5),
    ('ITIC', 2, 4, 'AEE-1051', 'Probabilidad y Estadística', 5),
    ('ITIC', 2, 5, 'TIC-1012', 'Electricidad y Magnetismo para TICs', 4),
    ('ITIC', 2, 6, 'TIC-1008', 'Contabilidad y Costos', 4),

    ('ITIC', 3, 1, 'ACF-0904', 'Cálculo Vectorial', 5),
    ('ITIC', 3, 2, 'AED-1026', 'Estructura de Datos', 5),
    ('ITIC', 3, 3, 'TIC-1002', 'Administración y Contabilidad de TI', 4),
    ('ITIC', 3, 4, 'TIC-1018', 'Matemáticas para la Toma de Decisiones', 4),
    ('ITIC', 3, 5, 'TIF-1015', 'Fundamentos de Redes', 5),
    ('ITIC', 3, 6, 'TIF-1007', 'Circuitos Eléctricos y Electrónicos', 5),

    ('ITIC', 4, 1, 'ACF-0905', 'Ecuaciones Diferenciales', 5),
    ('ITIC', 4, 2, 'AEF-1031', 'Fundamentos de Base de Datos', 5),
    ('ITIC', 4, 3, 'TIF-1023', 'Redes de Computadoras y Enrutamiento', 5),
    ('ITIC', 4, 4, 'TIF-1022', 'Programación Web Frontend y Backend', 5),
    ('ITIC', 4, 5, 'TID-1004', 'Arquitectura de Computadoras TICs', 5),
    ('ITIC', 4, 6, 'SCA-1026', 'Taller de Sistemas Operativos', 4),

    ('ITIC', 5, 1, 'TIB-1026', 'Taller de Base de Datos', 4),
    ('ITIC', 5, 2, 'TIF-1011', 'Enrutamiento y Conmutación en Redes', 5),
    ('ITIC', 5, 3, 'TIF-1028', 'Tecnologías Inalámbricas y Móviles', 5),
    ('ITIC', 5, 4, 'TIF-1017', 'Ingeniería de Software para TICs', 5),
    ('ITIC', 5, 5, 'TIC-1025', 'Sistemas Operativos Distribuidos', 4),
    ('ITIC', 5, 6, 'ACA-0909', 'Taller de Investigación I', 4),

    ('ITIC', 6, 1, 'TIF-1009', 'Desarrollo de Aplicaciones Móviles I', 5),
    ('ITIC', 6, 2, 'TIF-1024', 'Seguridad Informática y Criptografía', 5),
    ('ITIC', 6, 3, 'TIF-1003', 'Administración de Redes y Servidores', 5),
    ('ITIC', 6, 4, 'TIC-1020', 'Negocios Electrónicos y Cloud', 4),
    ('ITIC', 6, 5, 'TIC-1005', 'Auditoría en Tecnologías de Información', 4),
    ('ITIC', 6, 6, 'ACA-0910', 'Taller de Investigación II', 4),

    ('ITIC', 7, 1, 'TIF-1021', 'Redes Inalámbricas y Móviles Avanzadas', 5),
    ('ITIC', 7, 2, 'TIF-1010', 'Desarrollo Web Integral y APIs', 5),
    ('ITIC', 7, 3, 'TIF-1025', 'Seguridad en Sistemas de Información', 5),
    ('ITIC', 7, 4, 'TIC-1014', 'Gestión de Infraestructura Tecnológica', 4),
    ('ITIC', 7, 5, 'TIC-1017', 'Inteligencia de Negocios y Big Data', 4),
    ('ITIC', 7, 6, 'ACD-0908', 'Desarrollo Sustentable', 4),

    ('ITIC', 8, 1, 'TIF-1006', 'Cómputo en la Nube y Microservicios', 5),
    ('ITIC', 8, 2, 'TIF-1016', 'Internet de las Cosas (IoT)', 5),
    ('ITIC', 8, 3, 'TIF-1008', 'Desarrollo Seguro de Aplicaciones', 5),
    ('ITIC', 8, 4, 'TIC-1026', 'Servicios de Infraestructura TI', 4),
    ('ITIC', 8, 5, 'TIC-1013', 'Gobierno y Gobernanza de TI', 4),
    ('ITIC', 8, 6, 'TIC-1021', 'Proyecto Integrador de TICs', 4),

    ('ITIC', 9, 1, 'RES-0001', 'Residencia Profesional TICs', 10),
    ('ITIC', 9, 2, 'ESP-ITIC', 'Especialidad en Ciberseguridad y Tecnologías Cloud', 10),
    ('ITIC', 9, 3, 'ACT-0001', 'Servicio Social y Actividades Complementarias', 5),

    -- =================== IQUE: INGENIERÍA QUÍMICA ===================
    ('IQUE', 1, 1, 'ACF-0901', 'Cálculo Diferencial', 5),
    ('IQUE', 1, 2, 'QUF-1020', 'Química Inorgánica', 5),
    ('IQUE', 1, 3, 'ACC-0906', 'Fundamentos de Investigación', 4),
    ('IQUE', 1, 4, 'ACA-0907', 'Taller de Ética', 4),
    ('IQUE', 1, 5, 'ACF-0905', 'Física General', 5),
    ('IQUE', 1, 6, 'QUC-1019', 'Programación Básica para Procesos', 4),

    ('IQUE', 2, 1, 'ACF-0902', 'Cálculo Integral', 5),
    ('IQUE', 2, 2, 'QUF-1018', 'Química Analítica', 5),
    ('IQUE', 2, 3, 'ACF-0903', 'Álgebra Lineal', 5),
    ('IQUE', 2, 4, 'QUF-1026', 'Termodinámica Química', 5),
    ('IQUE', 2, 5, 'QUC-1015', 'Mecánica Clásica', 4),
    ('IQUE', 2, 6, 'ACA-0908', 'Comunicación Humana en las Organizaciones', 4),

    ('IQUE', 3, 1, 'ACF-0904', 'Cálculo Vectorial', 5),
    ('IQUE', 3, 2, 'QUF-1013', 'Fisicoquímica I', 5),
    ('IQUE', 3, 3, 'QUF-1027', 'Termodinámica de Sustancias Puras', 5),
    ('IQUE', 3, 4, 'QUC-1017', 'Métodos Numéricos en Ingeniería Química', 4),
    ('IQUE', 3, 5, 'QUF-1002', 'Balances de Materia y Energía', 5),
    ('IQUE', 3, 6, 'QUC-1014', 'Legislación Ambiental Industrial', 4),

    ('IQUE', 4, 1, 'ACF-0905', 'Ecuaciones Diferenciales', 5),
    ('IQUE', 4, 2, 'QUF-1014', 'Fisicoquímica II', 5),
    ('IQUE', 4, 3, 'QUF-1016', 'Mecánica de Fluidos de Procesos', 5),
    ('IQUE', 4, 4, 'QUF-1021', 'Procesos de Separación I', 5),
    ('IQUE', 4, 5, 'QUF-1004', 'Cinética Química y Catálisis', 5),
    ('IQUE', 4, 6, 'QUC-1024', 'Seguridad e Higiene Industrial', 4),

    ('IQUE', 5, 1, 'QUF-1028', 'Transferencia de Calor en Procesos', 5),
    ('IQUE', 5, 2, 'QUF-1022', 'Procesos de Separación II', 5),
    ('IQUE', 5, 3, 'QUF-1023', 'Reactores Químicos Homogéneos', 5),
    ('IQUE', 5, 4, 'QUC-1005', 'Control de Calidad en Laboratorios', 4),
    ('IQUE', 5, 5, 'ACA-0909', 'Taller de Investigación I', 4),
    ('IQUE', 5, 6, 'QUC-1012', 'Ingeniería Ambiental y Tratamiento de Efluentes', 4),

    ('IQUE', 6, 1, 'QUF-1017', 'Operaciones Unitarias I', 5),
    ('IQUE', 6, 2, 'QUF-1008', 'Dinámica y Control de Procesos Químicos', 5),
    ('IQUE', 6, 3, 'QUF-1025', 'Simulación de Procesos Químicos', 5),
    ('IQUE', 6, 4, 'QUC-1013', 'Instrumentación y Control Industrial', 4),
    ('IQUE', 6, 5, 'ACA-0910', 'Taller de Investigación II', 4),
    ('IQUE', 6, 6, 'QUC-1006', 'Corrosión y Protección de Materiales', 4),

    ('IQUE', 7, 1, 'QUF-1012', 'Fenómenos de Transporte Molecular', 5),
    ('IQUE', 7, 2, 'QUF-1005', 'Cinética y Reactores Catalíticos Heterogéneos', 5),
    ('IQUE', 7, 3, 'QUF-1007', 'Diseño de Plantas y Procesos Químicos', 5),
    ('IQUE', 7, 4, 'QUC-1020', 'Procesos de Bioingeniería y Fermentación', 4),
    ('IQUE', 7, 5, 'ACA-0911', 'Taller de Titulación I', 4),
    ('IQUE', 7, 6, 'ACD-0908', 'Desarrollo Sustentable', 4),

    ('IQUE', 8, 1, 'QUF-1029', 'Síntesis y Optimización de Procesos', 5),
    ('IQUE', 8, 2, 'QUF-1027', 'Tópicos Avanzados de Separación', 5),
    ('IQUE', 8, 3, 'QUF-1015', 'Ingeniería de Reactores Avanzada', 5),
    ('IQUE', 8, 4, 'QUC-1003', 'Biotecnología Industrial', 4),
    ('IQUE', 8, 5, 'QUC-1025', 'Seguridad de Procesos Químicos', 4),
    ('IQUE', 8, 6, 'QUC-1011', 'Evaluación de Impacto Ambiental', 4),

    ('IQUE', 9, 1, 'RES-0001', 'Residencia Profesional Química', 10),
    ('IQUE', 9, 2, 'ESP-IQUE', 'Especialidad en Ingeniería de Procesos y Ambiental', 10),
    ('IQUE', 9, 3, 'ACT-0001', 'Servicio Social y Actividades Complementarias', 5),

    -- =================== IGEM: ING. EN GESTIÓN EMPRESARIAL ===================
    ('IGEM', 1, 1, 'ACF-0901', 'Cálculo Diferencial', 5),
    ('IGEM', 1, 2, 'GEF-1009', 'Fundamentos de Gestión Empresarial', 5),
    ('IGEM', 1, 3, 'ACA-0907', 'Taller de Ética', 4),
    ('IGEM', 1, 4, 'GEF-1005', 'Contabilidad Orientada a los Negocios', 5),
    ('IGEM', 1, 5, 'ACC-0906', 'Fundamentos de Investigación', 4),
    ('IGEM', 1, 6, 'GEC-1018', 'Legislación Laboral Empresarial', 4),

    ('IGEM', 2, 1, 'ACF-0902', 'Cálculo Integral', 5),
    ('IGEM', 2, 2, 'GEF-1006', 'Contabilidad Financiera y Costos', 5),
    ('IGEM', 2, 3, 'GEF-1024', 'Software de Aplicación Ejecutivo', 5),
    ('IGEM', 2, 4, 'GEC-1007', 'Dinámica Social Organizacional', 4),
    ('IGEM', 2, 5, 'ACA-0908', 'Taller de Liderazgo', 4),
    ('IGEM', 2, 6, 'GEC-1019', 'Marco Legal de las Organizaciones', 4),

    ('IGEM', 3, 1, 'ACF-0903', 'Álgebra Lineal', 5),
    ('IGEM', 3, 2, 'AEE-1051', 'Estadística Inferencial I', 5),
    ('IGEM', 3, 3, 'GEF-1004', 'Costos Empresariales de Producción', 5),
    ('IGEM', 3, 4, 'GEC-1014', 'Habilidades Directivas I', 4),
    ('IGEM', 3, 5, 'GEC-1008', 'Economía Empresarial', 4),
    ('IGEM', 3, 6, 'GEF-1012', 'Gestión del Capital Humano', 5),

    ('IGEM', 4, 1, 'AEE-1052', 'Estadística Inferencial II', 5),
    ('IGEM', 4, 2, 'GEF-1020', 'Métodos Cuantitativos de Gestión', 5),
    ('IGEM', 4, 3, 'GEF-1003', 'Costos de Manufactura y Servicios', 5),
    ('IGEM', 4, 4, 'GEC-1015', 'Habilidades Directivas II', 4),
    ('IGEM', 4, 5, 'GEC-1021', 'Macroeconomía Aplicada', 4),
    ('IGEM', 4, 6, 'GEF-1022', 'Fundamentos de Mercadotecnia', 5),

    ('IGEM', 5, 1, 'GEF-1008', 'Finanzas de las Organizaciones', 5),
    ('IGEM', 5, 2, 'GEF-1019', 'Investigación de Operaciones Empresariales', 5),
    ('IGEM', 5, 3, 'GEF-1011', 'Gestión Estratégica del Capital Humano', 5),
    ('IGEM', 5, 4, 'GEF-1023', 'Mercadotecnia Estratégica', 5),
    ('IGEM', 5, 5, 'GEF-1025', 'Producción y Logística de Distribución', 5),
    ('IGEM', 5, 6, 'ACA-0909', 'Taller de Investigación I', 4),

    ('IGEM', 6, 1, 'GEC-1002', 'Administración de la Salud y Seguridad Ocupacional', 4),
    ('IGEM', 6, 2, 'GEF-1007', 'Finanzas Corporativas y Bursátiles', 5),
    ('IGEM', 6, 3, 'GEF-1010', 'Formulación y Evaluación de Proyectos de Negocio', 5),
    ('IGEM', 6, 4, 'GEC-1003', 'Comercio Internacional', 4),
    ('IGEM', 6, 5, 'GEC-1017', 'Innovación y Emprendimiento Tecnológico', 4),
    ('IGEM', 6, 6, 'ACA-0910', 'Taller de Investigación II', 4),

    ('IGEM', 7, 1, 'GEF-1009', 'Finanzas Estratégicas y Riesgo', 5),
    ('IGEM', 7, 2, 'GEF-1013', 'Gestión de la Cadena de Suministro', 5),
    ('IGEM', 7, 3, 'GEC-1004', 'Comercio Electrónico y Mercadotecnia Digital', 4),
    ('IGEM', 7, 4, 'GEF-1006', 'Desarrollo de Nuevos Negocios', 5),
    ('IGEM', 7, 5, 'ACA-0911', 'Taller de Titulación I', 4),
    ('IGEM', 7, 6, 'ACD-0908', 'Desarrollo Sustentable', 4),

    ('IGEM', 8, 1, 'GEC-1001', 'Auditoría Administrativa y de Gestión', 4),
    ('IGEM', 8, 2, 'GEF-1021', 'Modelos de Negocio en la Era Digital', 5),
    ('IGEM', 8, 3, 'GEC-1016', 'Gestión de la Innovación y Propiedad Intelectual', 4),
    ('IGEM', 8, 4, 'GEC-1022', 'Negociación y Resolución de Conflictos', 4),
    ('IGEM', 8, 5, 'GEF-1017', 'Inteligencia Estratégica Competitiva', 5),
    ('IGEM', 8, 6, 'GEC-1023', 'Proyecto Integrador de Gestión Empresarial', 4),

    ('IGEM', 9, 1, 'RES-0001', 'Residencia Profesional Gestión Empresarial', 10),
    ('IGEM', 9, 2, 'ESP-IGEM', 'Especialidad en Dirección Estratégica y Finanzas', 10),
    ('IGEM', 9, 3, 'ACT-0001', 'Servicio Social y Actividades Complementarias', 5);

-- 3. Turnos de reinscripción institucional
CREATE TEMP TABLE demo_turno (letra text, nombre text, entrada int, edificio text, cupo int);
INSERT INTO demo_turno VALUES
    ('A', 'Matutino', 7, 'D', 30),
    ('B', 'Mixto', 11, 'E', 25),
    ('C', 'Vespertino', 14, 'F', 20);

-- 4. Inserción de catálogo de materias en reinscripción
INSERT INTO reinscripcion.materia (nombre, creditos)
SELECT DISTINCT r.nombre, r.creditos
FROM demo_reticula r
WHERE NOT EXISTS (SELECT 1 FROM reinscripcion.materia m WHERE m.nombre = r.nombre);

-- 5. Creación de Bloques por Carrera y Semestre
-- Bloques normales A (Matutino) y B (Mixto) para todos los semestres y carreras
INSERT INTO reinscripcion.bloque (periodo, clave, nombre, semestre, carrera)
SELECT 'DEMO7',
       r.semestre || t.letra || '-' || r.carrera,
       'Bloque ' || r.semestre || t.letra || ' ' || r.carrera || ' (' || t.nombre || ')',
       r.semestre,
       r.carrera
FROM (SELECT DISTINCT carrera, semestre FROM demo_reticula) r
CROSS JOIN demo_turno t
WHERE t.letra IN ('A', 'B') OR (r.semestre = 7 AND t.letra = 'C')
ON CONFLICT (periodo, clave) DO UPDATE
SET nombre = EXCLUDED.nombre, semestre = EXCLUDED.semestre, carrera = EXCLUDED.carrera;

-- Aliases estándar para ISIC 7 (7A, 7B, 7C)
INSERT INTO reinscripcion.bloque (periodo, clave, nombre, semestre, carrera)
VALUES
    ('DEMO7', '7A', 'Bloque 7A ISIC (Matutino)', 7, 'ISIC'),
    ('DEMO7', '7B', 'Bloque 7B ISIC (Mixto)', 7, 'ISIC'),
    ('DEMO7', '7C', 'Bloque 7C ISIC (Vespertino)', 7, 'ISIC')
ON CONFLICT (periodo, clave) DO UPDATE
SET nombre = EXCLUDED.nombre, semestre = EXCLUDED.semestre, carrera = EXCLUDED.carrera;

-- 6. Creación de Grupos por Materia y Bloque
INSERT INTO reinscripcion.grupo (periodo, materia_id, clave, cupo)
SELECT 'DEMO7', m.id, r.semestre || t.letra || '-' || r.carrera, t.cupo
FROM demo_reticula r
JOIN LATERAL (SELECT id FROM reinscripcion.materia WHERE nombre = r.nombre LIMIT 1) m ON true
CROSS JOIN demo_turno t
WHERE t.letra IN ('A', 'B') OR (r.semestre = 7 AND t.letra = 'C')
ON CONFLICT (periodo, materia_id, clave) DO UPDATE SET cupo = EXCLUDED.cupo;

-- Grupos para aliases 7A, 7B, 7C
INSERT INTO reinscripcion.grupo (periodo, materia_id, clave, cupo)
SELECT 'DEMO7', m.id, '7' || t.letra, t.cupo
FROM demo_reticula r
JOIN LATERAL (SELECT id FROM reinscripcion.materia WHERE nombre = r.nombre LIMIT 1) m ON true
CROSS JOIN demo_turno t
WHERE r.carrera = 'ISIC' AND r.semestre = 7
ON CONFLICT (periodo, materia_id, clave) DO UPDATE SET cupo = EXCLUDED.cupo;

-- 7. Asociación Bloque <-> Grupos
INSERT INTO reinscripcion.bloque_grupo (bloque_id, grupo_id)
SELECT b.id, g.id
FROM reinscripcion.bloque b
JOIN reinscripcion.grupo g ON g.periodo = b.periodo AND g.clave = b.clave
WHERE b.periodo = 'DEMO7'
ON CONFLICT DO NOTHING;

-- 8. Horarios semanales por grupo (Lunes a Viernes)
INSERT INTO reinscripcion.horario (grupo_id, dia, hora_inicio, hora_fin, aula)
SELECT g.id, d.dia,
       make_time(t.entrada + r.orden - 1, 0, 0),
       make_time(t.entrada + r.orden, 0, 0),
       t.edificio || (r.semestre * 10 + r.orden)
FROM demo_reticula r
JOIN LATERAL (SELECT id FROM reinscripcion.materia WHERE nombre = r.nombre LIMIT 1) m ON true
CROSS JOIN demo_turno t
JOIN reinscripcion.grupo g ON g.periodo = 'DEMO7' AND g.materia_id = m.id AND g.clave = r.semestre || t.letra || '-' || r.carrera
CROSS JOIN generate_series(1, 5) AS d(dia)
WHERE (t.letra IN ('A', 'B') OR (r.semestre = 7 AND t.letra = 'C'))
  AND (r.creditos >= 5 OR d.dia <> (r.orden - 1) % 5 + 1)
ON CONFLICT (grupo_id, dia) DO UPDATE
SET hora_inicio = EXCLUDED.hora_inicio, hora_fin = EXCLUDED.hora_fin, aula = EXCLUDED.aula;

-- Horarios para los grupos alias 7A, 7B, 7C
INSERT INTO reinscripcion.horario (grupo_id, dia, hora_inicio, hora_fin, aula)
SELECT g.id, d.dia,
       make_time(t.entrada + r.orden - 1, 0, 0),
       make_time(t.entrada + r.orden, 0, 0),
       t.edificio || (r.semestre * 10 + r.orden)
FROM demo_reticula r
JOIN LATERAL (SELECT id FROM reinscripcion.materia WHERE nombre = r.nombre LIMIT 1) m ON true
CROSS JOIN demo_turno t
JOIN reinscripcion.grupo g ON g.periodo = 'DEMO7' AND g.materia_id = m.id AND g.clave = '7' || t.letra
CROSS JOIN generate_series(1, 5) AS d(dia)
WHERE r.carrera = 'ISIC' AND r.semestre = 7
  AND (r.creditos >= 5 OR d.dia <> (r.orden - 1) % 5 + 1)
ON CONFLICT (grupo_id, dia) DO UPDATE
SET hora_inicio = EXCLUDED.hora_inicio, hora_fin = EXCLUDED.hora_fin, aula = EXCLUDED.aula;

-- 9. CITAS OFICIALES ESCALONADAS (Slots de 20 min en calendario de 2 días)
INSERT INTO reinscripcion.cita (alumno, periodo, inicio, creditos_min, creditos_max, semestre, finalizada_en)
VALUES
    -- Alumno demostración genérico
    ('alumno-demostracion', 'DEMO7', clock_timestamp() - interval '5 minutes', 24, 30, 7, NULL),

    -- Semestre 7: Casos clave de evaluación
    ('22280101', 'DEMO7', clock_timestamp() - interval '5 minutes', 24, 30, 7, NULL), -- Ana Sofía (ISIC 7, Activa)
    ('22280105', 'DEMO7', clock_timestamp() - interval '5 minutes', 24, 30, 7, NULL), -- Brenda (ISIC 7, Activa concurrente)
    ('22280102', 'DEMO7', clock_timestamp() - interval '5 minutes', 24, 30, 7, NULL), -- Luis Fernando (IIND 7, Adeudo $2,850)
    ('22280103', 'DEMO7', clock_timestamp() + interval '20 minutes', 24, 30, 7, NULL), -- Diego (ISIC 7, En 20 min)
    ('22280109', 'DEMO7', clock_timestamp() + interval '40 minutes', 24, 30, 7, NULL), -- Rodrigo (IGEM 7, En 40 min)
    ('22280106', 'DEMO7', clock_timestamp() + interval '1 day', 24, 30, 7, NULL),      -- Valeria (IMEC 7, Cita mañana)
    ('22280104', 'DEMO7', clock_timestamp() - interval '40 minutes', 24, 30, 7, NULL), -- Carlos (ISIC 7, Expirada hace 20 min)
    ('22280107', 'DEMO7', clock_timestamp() - interval '2 hours', 24, 30, 7, NULL),    -- Javier (IQUE 7, Expirada matutino)
    ('22280108', 'DEMO7', clock_timestamp() - interval '1 hour', 24, 30, 7, clock_timestamp() - interval '45 minutes'), -- Montserrat (ISIC 7, Reinscrita 7B)
    ('22280110', 'DEMO7', clock_timestamp() - interval '50 minutes', 24, 30, 7, clock_timestamp() - interval '35 minutes'), -- Alejandro (IIND 7, Reinscrito 7A)
    ('22280112', 'DEMO7', clock_timestamp() - interval '5 minutes', 24, 30, 7, NULL), -- Esteban (ITIC 7, Activo)

    -- Semestres 1 al 6 y 8 al 9 para probar variedad completa de carreras y semestres
    ('22280111', 'DEMO7', clock_timestamp() - interval '5 minutes', 24, 30, 1, NULL), -- Mariana (ISIC 1° sem, Activo)
    ('22280113', 'DEMO7', clock_timestamp() - interval '5 minutes', 24, 30, 2, NULL), -- Daniela (IIND 2° sem, Activo)
    ('22280114', 'DEMO7', clock_timestamp() - interval '5 minutes', 24, 30, 3, NULL), -- Héctor (IMEC 3° sem, Activo)
    ('22280115', 'DEMO7', clock_timestamp() - interval '5 minutes', 24, 30, 4, NULL), -- Fabiola (IQUE 4° sem, Activo)
    ('22280116', 'DEMO7', clock_timestamp() - interval '5 minutes', 24, 30, 5, NULL), -- Jorge (IGEM 5° sem, Activo)
    ('22280117', 'DEMO7', clock_timestamp() - interval '5 minutes', 24, 30, 6, NULL), -- Paola (ISIC 6° sem, Activo)
    ('22280118', 'DEMO7', clock_timestamp() - interval '5 minutes', 24, 30, 8, NULL), -- Ricardo (ITIC 8° sem, Activo)
    ('22280120', 'DEMO7', clock_timestamp() - interval '40 minutes', 24, 30, 8, NULL), -- Adrián (IMEC 8° sem, Vencido)
    ('22280119', 'DEMO7', clock_timestamp() - interval '5 minutes', 20, 25, 9, NULL)  -- Carmen (IIND 9° sem, Activo)
ON CONFLICT (alumno, periodo) DO UPDATE
SET inicio = EXCLUDED.inicio, creditos_min = EXCLUDED.creditos_min, creditos_max = EXCLUDED.creditos_max,
    semestre = EXCLUDED.semestre, finalizada_en = EXCLUDED.finalizada_en;

-- 10. Selecciones previas confirmadas para Montserrat (Bloque 7B-ISIC) y Alejandro (Bloque 7A-IIND)
INSERT INTO reinscripcion.seleccion (cita_id, grupo_id)
SELECT c.id, bg.grupo_id
FROM reinscripcion.cita c
JOIN reinscripcion.bloque b ON b.periodo = c.periodo AND b.clave = '7B-ISIC'
JOIN reinscripcion.bloque_grupo bg ON bg.bloque_id = b.id
WHERE c.alumno = '22280108' AND c.periodo = 'DEMO7'
ON CONFLICT DO NOTHING;

INSERT INTO reinscripcion.seleccion (cita_id, grupo_id)
SELECT c.id, bg.grupo_id
FROM reinscripcion.cita c
JOIN reinscripcion.bloque b ON b.periodo = c.periodo AND b.clave = '7A-IIND'
JOIN reinscripcion.bloque_grupo bg ON bg.bloque_id = b.id
WHERE c.alumno = '22280110' AND c.periodo = 'DEMO7'
ON CONFLICT DO NOTHING;

-- 11. Sincronización en tabla institucional citas_reinscripcion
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

-- 12. GENERACIÓN AUTOMÁTICA DE 240 ALUMNOS (5 ALUMNOS POR SLOT EN CALENDARIO DE 2 DÍAS: 07:00 A 15:00 H)
DO $$
DECLARE
    v_nombres text[] := ARRAY['Santiago','Mateo','Sebastián','Leonardo','Matías','Emiliano','Diego','Daniel','Alexander','Sofía','Valentina','Isabella','Camila','Valeria','Mariana','Gabriela','Sara','Daniela'];
    v_apellidos text[] := ARRAY['Hernández','García','Martínez','López','González','Pérez','Rodríguez','Sánchez','Ramírez','Cruz','Flores','Gómez','Morales','Vázquez','Reyes','Jiménez','Torres','Díaz'];
    v_carreras int[] := ARRAY[1, 2, 3, 4, 5, 6];
    i int;
    v_nc text;
    v_dia int;
    v_slot int;
    v_sem int;
    v_carrera int;
    v_nombre text;
    v_paterno text;
    v_materno text;
    v_prom numeric(5,2);
    v_inicio timestamptz;
    v_base_dia timestamptz;
BEGIN
    FOR i IN 1..240 LOOP
        v_nc := '2228' || (1000 + i)::text;
        -- Día 0 = Hoy, Día 1 = Mañana (120 alumnos por día)
        v_dia := (i - 1) / 120;
        -- Slot de 20 minutos (0 a 23 dentro del día, entre 07:00 y 15:00)
        v_slot := ((i - 1) % 120) / 5;
        -- Semestre rotado del 1 al 9
        v_sem := ((i - 1) % 9) + 1;
        -- Carrera rotada entre las 6
        v_carrera := v_carreras[((i - 1) % 6) + 1];
        -- Promedio descendente por mérito (de 99.80 a 70.00)
        v_prom := round((99.80 - ((i - 1)::numeric * 0.124))::numeric, 2);

        v_nombre := v_nombres[((i * 3) % array_length(v_nombres, 1)) + 1];
        v_paterno := v_apellidos[((i * 5) % array_length(v_apellidos, 1)) + 1];
        v_materno := v_apellidos[((i * 7) % array_length(v_apellidos, 1)) + 1];

        -- Hora de inicio del slot: fecha base de hoy/mañana a las 07:00 + (v_slot * 20 min)
        v_base_dia := date_trunc('day', clock_timestamp()) + (v_dia || ' days')::interval + interval '7 hours';
        v_inicio := v_base_dia + (v_slot * 20 || ' minutes')::interval;

        -- Insertar en alumnos
        INSERT INTO alumnos (
            numero_control, id_carrera, nombre, apellido_paterno, apellido_materno,
            correo_institucional, semestre_actual, promedio_general, promedio_periodo_anterior,
            creditos_acumulados, materias_reprobadas_pendientes, en_curso_especial, estatus_academico
        ) VALUES (
            v_nc, v_carrera, v_nombre, v_paterno, v_materno,
            'l' || v_nc || '@toluca.tecnm.mx', v_sem, v_prom, v_prom,
            (v_sem - 1) * 28, 0, false, 'VIGENTE'
        ) ON CONFLICT (numero_control) DO UPDATE
        SET id_carrera = EXCLUDED.id_carrera,
            semestre_actual = EXCLUDED.semestre_actual,
            promedio_general = EXCLUDED.promedio_general;

        -- Insertar usuario con contraseña Demo1234! (usando el hash de 22280101)
        INSERT INTO usuarios (username, password_hash, rol, numero_control, nombre_completo, activo)
        VALUES (
            v_nc,
            '$2a$10$VZUqvc.X.Dzba2izVrpeOOSuxFr1zioe395mlmxKbjE/xHpYmRF96',
            'ALUMNO',
            v_nc,
            v_nombre || ' ' || v_paterno || ' ' || v_materno,
            true
        ) ON CONFLICT (username) DO NOTHING;

        -- Insertar cita oficial de reinscripcion
        INSERT INTO reinscripcion.cita (alumno, periodo, inicio, creditos_min, creditos_max, semestre, finalizada_en)
        VALUES (
            v_nc, 'DEMO7', v_inicio, 20, 36, v_sem, NULL
        ) ON CONFLICT (alumno, periodo) DO UPDATE
        SET inicio = EXCLUDED.inicio,
            semestre = EXCLUDED.semestre,
            creditos_min = EXCLUDED.creditos_min,
            creditos_max = EXCLUDED.creditos_max;

    END LOOP;
END $$;
