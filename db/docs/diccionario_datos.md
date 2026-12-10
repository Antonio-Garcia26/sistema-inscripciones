# Diccionario de Datos - Sistema de Reinscripciones

Base de datos: **PostgreSQL 17** (`inscripciones_db`)  
Responsable de esquema y entidades compartidas: **Equipo 6 (`academico` / `db`)**

---

## 1. Catálogos Académicos e Infraestructura

### `periodos`
Administra los ciclos escolares y las ventanas globales de reinscripción.
| Columna | Tipo | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `id_periodo` | `SERIAL` | NO | `PK` | Identificador único del periodo |
| `clave_periodo` | `VARCHAR(10)` | NO | `UNIQUE` | Clave corta (ej. `2026-2`) |
| `nombre` | `VARCHAR(60)` | NO | | Nombre descriptivo del ciclo |
| `fecha_inicio` | `DATE` | NO | | Inicio oficial del semestre |
| `fecha_fin` | `DATE` | NO | | Fin oficial del semestre |
| `inicio_reinscripciones` | `TIMESTAMP` | NO | | Apertura global del proceso |
| `fin_reinscripciones` | `TIMESTAMP` | NO | | Cierre global del proceso |
| `estatus` | `VARCHAR(15)` | NO | `'PLANEADO'`, `'ACTIVO'`, `'CERRADO'` | Estado del ciclo escolar |

### `carreras`
Programas educativos ofertados por la institución.
| Columna | Tipo | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `id_carrera` | `SERIAL` | NO | `PK` | Identificador de la carrera |
| `clave_oficial` | `VARCHAR(20)` | NO | `UNIQUE` | Clave oficial del plan de estudios (ej. `ISIC-2010-224`) |
| `nombre` | `VARCHAR(120)` | NO | | Nombre completo de la carrera |
| `siglas` | `VARCHAR(10)` | NO | `UNIQUE` | Siglas (ej. `ISIC`, `ITIC`) |
| `creditos_totales` | `INT` | NO | `> 0` | Créditos requeridos para egresar |
| `activa` | `BOOLEAN` | NO | `DEFAULT TRUE` | Indica si admite inscripciones |

### `materias`
Catálogo general de asignaturas.
| Columna | Tipo | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `id_materia` | `SERIAL` | NO | `PK` | Identificador de la asignatura |
| `clave_materia` | `VARCHAR(15)` | NO | `UNIQUE` | Clave oficial (ej. `ACF-0901`) |
| `nombre` | `VARCHAR(120)` | NO | | Nombre de la materia |
| `creditos` | `INT` | NO | `> 0` | Valor en créditos SATCA |

### `reticula`
Mapa curricular que vincula carreras con materias y su semestre sugerido.
| Columna | Tipo | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `id_reticula` | `SERIAL` | NO | `PK` | Identificador del nodo reticular |
| `id_carrera` | `INT` | NO | `FK -> carreras(id_carrera)` | Carrera a la que pertenece |
| `id_materia` | `INT` | NO | `FK -> materias(id_materia)` | Materia asignada |
| `semestre_sugerido` | `INT` | NO | `BETWEEN 1 AND 12` | Semestre recomendado en plan |
| `es_especialidad` | `BOOLEAN` | NO | `DEFAULT FALSE` | Indica si pertenece a módulo de especialidad |

### `seriacion_materias`
Define prerrequisitos obligatorios por carrera antes de cursar una materia objetivo.
| Columna | Tipo | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `id_seriacion` | `SERIAL` | NO | `PK` | Identificador de la regla |
| `id_carrera` | `INT` | NO | `FK -> carreras(id_carrera)` | Plan de estudios donde aplica |
| `id_materia_objetivo` | `INT` | NO | `FK -> materias(id_materia)` | Materia que se desea inscribir |
| `id_materia_requisito` | `INT` | NO | `FK -> materias(id_materia)` | Materia que debe estar acreditada |

### `docentes`
Catálogo de profesores asignables a grupos.
| Columna | Tipo | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `id_docente` | `SERIAL` | NO | `PK` | Identificador del docente |
| `rfc` | `VARCHAR(13)` | NO | `UNIQUE` | Registro Federal de Contribuyentes |
| `nombre_completo` | `VARCHAR(150)` | NO | | Nombre y apellidos |
| `correo_institucional` | `VARCHAR(100)` | NO | `UNIQUE` | Correo institucional |
| `activo` | `BOOLEAN` | NO | `DEFAULT TRUE` | Estatus laboral activo |

### `aulas`
Espacios físicos y laboratorios disponibles.
| Columna | Tipo | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `id_aula` | `SERIAL` | NO | `PK` | Identificador del aula |
| `edificio` | `VARCHAR(10)` | NO | `UNIQUE(edificio, salon)` | Edificio o módulo |
| `salon` | `VARCHAR(20)` | NO | `UNIQUE(edificio, salon)` | Código de salón o laboratorio |
| `capacidad_maxima` | `INT` | NO | `> 0` | Cupo físico máximo del espacio |

### `bloques_horarios`
Franjas horarias estandarizadas para evitar traslapes.
| Columna | Tipo | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `id_bloque` | `SERIAL` | NO | `PK` | Identificador del bloque |
| `hora_inicio` | `TIME` | NO | `UNIQUE(hora_inicio, hora_fin)` | Hora de inicio de clase |
| `hora_fin` | `TIME` | NO | `UNIQUE(hora_inicio, hora_fin)` | Hora de término de clase |
| `turno` | `VARCHAR(15)` | NO | `'MATUTINO'`, `'VESPERTINO'`, `'MIXTO'` | Turno académico |

---

## 2. Oferta Académica y Citas

### `grupos`
Grupos ofertados en un periodo académico específico.
| Columna | Tipo | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `id_grupo` | `SERIAL` | NO | `PK` | Identificador del grupo |
| `id_periodo` | `INT` | NO | `FK -> periodos(id_periodo)` | Periodo en que se oferta |
| `id_materia` | `INT` | NO | `FK -> materias(id_materia)` | Asignatura impartida |
| `id_docente` | `INT` | SÍ | `FK -> docentes(id_docente)` | Docente titular (puede iniciar nulo) |
| `clave_grupo` | `VARCHAR(10)` | NO | `UNIQUE(id_periodo, id_materia, clave_grupo)` | Clave del grupo (ej. `2A`) |
| `cupo_maximo` | `INT` | NO | `> 0` | Límite de alumnos permitidos |
| `cupo_ocupado` | `INT` | NO | `>= 0 AND <= cupo_maximo` | Conteo actual de inscritos (actualizado por trigger) |
| `estatus` | `VARCHAR(15)` | NO | `'ABIERTO'`, `'CERRADO'`, `'CANCELADO'` | Disponibilidad del grupo |

### `horarios_grupo`
Asignación de días, bloques y aulas para cada grupo (con validación de traslape de aula y docente por trigger).
| Columna | Tipo | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `id_horario` | `SERIAL` | NO | `PK` | Identificador de sesión |
| `id_grupo` | `INT` | NO | `FK -> grupos(id_grupo)` | Grupo al que pertenece |
| `id_aula` | `INT` | NO | `FK -> aulas(id_aula)` | Salón asignado |
| `id_bloque` | `INT` | NO | `FK -> bloques_horarios(id_bloque)` | Franja horaria |
| `dia_semana` | `INT` | NO | `BETWEEN 1 AND 6` | `1`=Lunes ... `6`=Sábado |

### `citas_reinscripcion`
Turnos individuales asignados a cada estudiante para realizar su carga académica.
| Columna | Tipo | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `id_cita` | `SERIAL` | NO | `PK` | Identificador de la cita |
| `id_periodo` | `INT` | NO | `FK -> periodos(id_periodo)` | Periodo de reinscripción |
| `numero_control` | `VARCHAR(10)` | NO | `FK -> alumnos(numero_control)` | Matrícula del estudiante |
| `fecha_hora_inicio` | `TIMESTAMP` | NO | | Inicio de ventana del alumno |
| `fecha_hora_fin` | `TIMESTAMP` | NO | `> fecha_hora_inicio` | Cierre de ventana del alumno |
| `creditos_minimos` | `INT` | NO | `>= 0` | Carga mínima autorizada |
| `creditos_maximos` | `INT` | NO | `>= creditos_minimos` | Carga máxima autorizada |
| `estatus` | `VARCHAR(20)` | NO | `'PROGRAMADA'`, `'ACTIVA'`, `'UTILIZADA'`, `'VENCIDA'`, `'REPROGRAMADA'` | Estado actual de la cita |
| `reprogramada` | `BOOLEAN` | NO | `DEFAULT FALSE` | Indica si tuvo cambio manual |

### `historial_reprogramaciones`
Bitácora de cambios manuales realizados a citas de reinscripción.
| Columna | Tipo | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `id_reprogramacion` | `SERIAL` | NO | `PK` | Identificador del movimiento |
| `id_cita` | `INT` | NO | `FK -> citas_reinscripcion(id_cita)` | Cita modificada |
| `fecha_inicio_anterior` | `TIMESTAMP` | NO | | Fecha inicio previa |
| `fecha_fin_anterior` | `TIMESTAMP` | NO | | Fecha fin previa |
| `fecha_inicio_nueva` | `TIMESTAMP` | NO | | Nueva fecha inicio |
| `fecha_fin_nueva` | `TIMESTAMP` | NO | | Nueva fecha fin |
| `motivo` | `TEXT` | NO | | Justificación del cambio |
| `usuario_autoriza` | `VARCHAR(80)` | NO | | Coordinador que autorizó |
| `fecha_registro` | `TIMESTAMP` | NO | `DEFAULT CURRENT_TIMESTAMP` | Marca de tiempo del registro |

---

## 3. Alumnos, Kárdex, Finanzas y Reinscripción (Tablas Compartidas)

### `alumnos`
| Columna | Tipo | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `numero_control` | `VARCHAR(10)` | NO | `PK` | Matrícula única del estudiante |
| `id_carrera` | `INT` | NO | `FK -> carreras(id_carrera)` | Carrera inscrita |
| `nombre` | `VARCHAR(80)` | NO | | Nombre(s) |
| `apellido_paterno` | `VARCHAR(60)` | NO | | Primer apellido |
| `apellido_materno` | `VARCHAR(60)` | SÍ | | Segundo apellido |
| `correo_institucional` | `VARCHAR(100)` | NO | `UNIQUE` | Correo institucional |
| `semestre_actual` | `INT` | NO | `BETWEEN 1 AND 15` | Semestre cursado |
| `promedio_general` | `NUMERIC(5,2)` | NO | `BETWEEN 0 AND 100` | Promedio acumulado |
| `promedio_periodo_anterior` | `NUMERIC(5,2)` | NO | `BETWEEN 0 AND 100` | Promedio del último semestre |
| `creditos_acumulados` | `INT` | NO | `>= 0` | Total de créditos aprobados |
| `materias_reprobadas_pendientes` | `INT` | NO | `>= 0` | Asignaturas no acreditadas pendientes |
| `en_curso_especial` | `BOOLEAN` | NO | `DEFAULT FALSE` | Bandera de curso especial |
| `estatus_academico` | `VARCHAR(20)` | NO | `'VIGENTE'`, `'BAJA_TEMPORAL'`, `'BAJA_DEFINITIVA'`, `'EGRESADO'` | Situación escolar |

### `cardex`
| Columna | Tipo | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `id_cardex` | `SERIAL` | NO | `PK` | Identificador del registro |
| `numero_control` | `VARCHAR(10)` | NO | `FK -> alumnos(numero_control)` | Estudiante |
| `id_materia` | `INT` | NO | `FK -> materias(id_materia)` | Materia cursada |
| `id_periodo` | `INT` | NO | `FK -> periodos(id_periodo)` | Periodo en que se cursó |
| `calificacion` | `INT` | NO | `BETWEEN 0 AND 100` | Calificación final (mínimo aprobatorio: `70`) |
| `oportunidad` | `VARCHAR(15)` | NO | `'ORDINARIO'`, `'REPETICION'`, `'ESPECIAL'` | Tipo de curso |
| `acreditada` | `BOOLEAN` | NO | `GENERATED ALWAYS AS (calificacion >= 70)` | Columna calculada |

### `adeudos` (Módulo Pagos / Finanzas)
| Columna | Tipo | Nulo | Restricciones / Default | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `id_adeudo` | `SERIAL` | NO | `PK` | Identificador del adeudo |
| `numero_control` | `VARCHAR(10)` | NO | `FK -> alumnos(numero_control)` | Alumno deudor |
| `area_origen` | `VARCHAR(30)` | NO | | Área que generó el bloqueo (ej. `RECURSOS_FINANCIEROS`, `BIBLIOTECA`) |
| `concepto` | `VARCHAR(150)` | NO | | Descripción del adeudo |
| `monto` | `NUMERIC(10,2)` | NO | `>= 0`, `DEFAULT 0.00` | Importe pendiente |
| `pagado` | `BOOLEAN` | NO | `DEFAULT FALSE` | `FALSE` bloquea reinscripción; `TRUE` libera |
| `fecha_registro` | `TIMESTAMP` | NO | `DEFAULT CURRENT_TIMESTAMP` | Fecha de alta |
| `fecha_liquidacion` | `TIMESTAMP` | SÍ | | Fecha en que se saldó |

### `inscripciones` y `detalle_inscripcion` (Módulo Reinscripción)
* `inscripciones`: `id_inscripcion (PK)`, `id_periodo (FK)`, `numero_control (FK)`, `id_cita (FK)`, `total_creditos`, `estatus` (`'BORRADOR'`, `'CONFIRMADA'`, `'CANCELADA'`), `fecha_confirmacion`.
* `detalle_inscripcion`: `id_detalle (PK)`, `id_inscripcion (FK)`, `id_grupo (FK)`, `tipo_curso` (`'ORDINARIO'`, `'REPETICION'`, `'ESPECIAL'`).

---

## 4. Procedimientos Almacenados Disponibles

* **`CALL sp_asignar_citas_periodo(p_id_periodo INT, p_fecha_inicio TIMESTAMP, p_alumnos_por_bloque INT)`**  
  Genera y asigna las citas de reinscripción de todos los alumnos `VIGENTE` ordenándolos por promedio y situación académica, calculando sus créditos mínimos y máximos.
* **`CALL sp_reprogramar_cita(p_id_cita INT, p_nueva_fecha_inicio TIMESTAMP, p_motivo TEXT, p_usuario_autoriza VARCHAR)`**  
  Actualiza el horario de una cita existente, marca `reprogramada = TRUE` e inserta automáticamente el respaldo en `historial_reprogramaciones`.