# Guía de Demostración del Sistema Integrado
## Instituto Tecnológico de Toluca · Sistema de Inscripciones y Servicios Escolares

Este documento contiene la guía paso a paso para la demostración del sistema, las credenciales de prueba, la correspondencia de módulos con cada equipo y las instrucciones de arranque y reinicio.

---

## 1. Arranque Rápido para la Demostración

Asegúrate de que **Docker Desktop** esté abierto y ejecutándose. Abre una terminal en la raíz del proyecto y ejecuta:

```bash
# 1. Detener contenedores previos y limpiar volúmenes para iniciar con datos limpios
docker compose down -v

# 2. Compilar e iniciar los servicios en segundo plano
docker compose up --build -d

# 3. Verificar que los servicios estén activos y saludables
docker compose ps
```

Una vez que los tres contenedores estén en ejecución (`inscripciones_db`, `inscripciones_backend`, `inscripciones_frontend`):

- **Frontend (Web):** [http://localhost:5173](http://localhost:5173)
- **Health Check:** [http://localhost:5173/actuator/health](http://localhost:5173/actuator/health) (o [http://localhost:8080/actuator/health](http://localhost:8080/actuator/health))
- **Base de Datos (PostgreSQL):** `localhost:5432` (usuario: `admin`, contraseña: `password_local_123`, bd: `inscripciones_db`)

---

## 2. Calendario de Reinscripciones y Directorio de Cuentas

El calendario oficial de reinscripciones comprende **Hoy y Mañana de 07:00 a 15:00 h**, organizado en **slots estrictos de 20 minutos** asignados de acuerdo al promedio general del estudiante.

Todas las cuentas usan la misma contraseña: **`Demo1234!`**

### Directorio de Estudiantes para Evaluación (Disponibles en el selector de Login)

| Matrícula | Nombre del Estudiante | Carrera | Promedio | Situación del Turno (Slot de 20 min) | Propósito en la Evaluación |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **`22280101`** | Ana Sofía Martínez López | Sistemas | 95.07 | **Turno en curso (Activa)** | Alumna regular sin adeudos; lista para seleccionar bloques, revisar horarios y confirmar carga. |
| **`22280105`** | Brenda Romero Castro | Sistemas | 94.80 | **Turno en curso (Activa)** | Mismo slot de Ana Sofía; permite probar concurrencia de alumnos y reducción de cupos en tiempo real. |
| **`22280102`** | Luis Fernando Hernández Gómez | Industrial | 88.00 | **Turno en curso (Con Adeudo)** | Su turno está abierto pero el sistema le **bloquea la reinscripción** por adeudo de $2,850.00 MXN. |
| **`22280103`** | Diego Torres Vega | Sistemas | 85.50 | **Turno próximo (en 20 min)** | Cita programada para el siguiente slot de hoy; muestra pantalla oficial de espera con hora de inicio. |
| **`22280109`** | Rodrigo Nava Salgado | Gestión Emp. | 83.20 | **Turno próximo (en 40 min)** | Cita programada para hoy en el segundo slot posterior. |
| **`22280106`** | Valeria Morales Sánchez | Mecatrónica | 81.40 | **Turno mañana (09:00 h)** | Cita programada para el segundo día del calendario escolar general. |
| **`22280104`** | Carlos Mendoza Rivas | Sistemas | 76.20 | **Turno vencido (hace 20 min)** | Su slot de 20 minutos concluyó; muestra mensaje de vencimiento y enlace a registrar Caso Crítico. |
| **`22280107`** | Javier Ortiz Delgado | Química | 72.80 | **Turno vencido (turno matutino)** | Turno matutino anterior no atendido; caso de rezago para seguimiento de coordinación. |
| **`22280108`** | Montserrat Domínguez Cruz | Sistemas (7° sem) | 91.40 | **Reinscripción completa** | Proceso completado exitosamente; muestra su carga de 28 créditos confirmada en Bloque 7B (Mixto). |
| **`22280110`** | Alejandro Ruiz Peñaloza | Industrial (7° sem) | 90.10 | **Reinscripción completa** | Proceso completado exitosamente en Bloque 7A (Matutino). |
| **`22280111`** | Mariana Vázquez Silva | Sistemas (1° sem) | 91.20 | **1° Semestre Activo** | Bloques de primer semestre de Sistemas (Cálculo Diferencial, Fundamentos de Prog, etc.). |
| **`22280113`** | Daniela Flores Reyes | Industrial (2° sem) | 88.50 | **2° Semestre Activo** | Bloques de segundo semestre de Industrial (Cálculo Integral, Álgebra Lineal, etc.). |
| **`22280114`** | Héctor Guadarrama León | Mecatrónica (3° sem) | 86.30 | **3° Semestre Activo** | Bloques de tercer semestre de Mecatrónica (Dinámica, Mecánica de Materiales, etc.). |
| **`22280115`** | Fabiola Castillo Nieto | Química (4° sem) | 85.80 | **4° Semestre Activo** | Bloques de cuarto semestre de Química (Fisicoquímica II, Mecánica de Fluidos, etc.). |
| **`22280116`** | Jorge Soto Mejía | Gestión Emp. (5° sem) | 87.10 | **5° Semestre Activo** | Bloques de quinto semestre de Gestión (Finanzas, Mercadotecnia Estratégica, etc.). |
| **`22280117`** | Paola Albarrán Cruz | Sistemas (6° sem) | 89.20 | **6° Semestre Activo** | Bloques de sexto semestre de Sistemas (Inteligencia Artificial, Lenguajes y Autómatas, etc.). |
| **`22280112`** | Esteban Pérez García | TICs (7° sem) | 87.60 | **7° Semestre Activo** | Bloques de séptimo semestre de TICs (Redes Inalámbricas, Desarrollo Web Integral, etc.). |
| **`22280118`** | Ricardo Lara Benítez | TICs (8° sem) | 86.90 | **8° Semestre Activo** | Bloques de octavo semestre de TICs (Cloud Computing, Internet de las Cosas IoT, etc.). |
| **`22280119`** | Carmen Pineda Sánchez | Industrial (9° sem) | 93.40 | **9° Semestre Activo** | Bloque terminal de noveno semestre (Residencia Profesional y Especialidad en Manufactura). |
| **`22280120`** | Adrián Gil Estrada | Mecatrónica (8° sem) | 79.10 | **8° Sem Vencido** | Turno de octavo semestre vencido para seguimiento y reprogramación. |

### Personal Institucional y Administrativo

| Correo Oficial | Nombre | Rol | Propósito en la Evaluación |
| :--- | :--- | :--- | :--- |
| `coordinacion@toluca.tecnm.mx` | Coordinación Académica | `COORDINADOR` | Atención y resolución de casos críticos de alumnos, tablero de reportes y notificaciones. |
| `finanzas@toluca.tecnm.mx` | Recursos Financieros | `FINANZAS` | Conciliación bancaria, adeudos pendientes institucionales y resumen financiero. |
| `admin@toluca.tecnm.mx` | Administrador del Sistema | `ADMIN` | Acceso global a todos los módulos: coordinación, finanzas, reportes y consola de notificaciones. |

> **Nota:** La pantalla de inicio de sesión (`/login`) cuenta con un **Directorio Oficial Interactivo** donde puedes consultar la lista completa de alumnos con su horario, promedio y situación, y seleccionarlos con un solo clic para ingresar de inmediato.

---

## 3. Matriz de Participación de los 8 Equipos

Todos los módulos y ramas fueron unificados e interconectados en el sistema local:

| Equipo | Módulo / Área | Aportación Integrada en el Sistema | Cómo Demostrarlo |
| :---: | :--- | :--- | :--- |
| **1** | **Infraestructura & Auth** | Seguridad JWT, control de sesiones, roles (`ALUMNO`, `COORDINADOR`, `FINANZAS`, `ADMIN`), contraseñas con BCrypt, filtros de seguridad, proxy Nginx y layout con navegación por rol. | Login en `/login`, botones rápidos, cierre de sesión y redirección automática según rol. |
| **2** | **Portal del Alumno** | Vista institucional del estudiante: bienvenida personalizada, resumen académico (promedio, créditos), consulta de Cárdex con calificaciones reales de PostgreSQL, visualizador de horarios y emisión de póliza/IMSS. | Entrar como `22280101` a `/alumno`. Ver Cárdex, Horarios y accesos directos en el menú lateral. |
| **3** | **Reinscripción** | Sistema de reinscripción por bloques horarios (Matutino 7A, Mixto 7B, Vespertino 7C), control de cupos en tiempo real, validación de créditos (28 créditos) y simulador con reinicio de turno. | Ir a `/reinscripcion`. Ver el turno activo, seleccionar el Bloque 7A, revisar horario y confirmar inscripción. |
| **4** | **Solicitudes & Casos** | Panel de trámites escolares para alumnos (orden de pago, facturación de pagos conciliados y registro de casos críticos) y bandeja de coordinación académica para resolver incidencias. | En `/solicitudes`, generar orden o crear caso crítico. En `/coordinacion`, revisar la bandeja y atender el caso. |
| **5** | **Pagos & Finanzas** | Módulo financiero: catálogo de adeudos, generación de referencias bancarias con algoritmo de línea de captura de 26 dígitos, estado de cuenta por alumno y conciliación bancaria. | En `/pagos`, el alumno `22280102` ve su adeudo de $2,850. En `/pagos/finanzas`, el área financiera ve métricas globales y conciliación. |
| **6** | **Base de Datos Compartida** | Esquema SQL relacional unificado (`01` al `11`), catálogo de carreras/materias, triggers de auditoría, bitácora y tablas de comprobantes y notificaciones utilizadas por los demás equipos. | Tablas compartidas `bitacora_auditoria`, `comprobantes_pago` y `envios_correo` alimentan los módulos de notificaciones y reportes. |
| **7** | **Tablero de Reportes** | Métricas agregadas en tiempo real de la base de datos: total de inscritos vs. meta, porcentaje de avance, alumnos con adeudo, desglose por carrera, filtros dinámicos y exportación a CSV. | Ir a `/reportes` como Coordinador, Finanzas o Admin. Filtrar por carrera o estado de pago y presionar "Exportar CSV". |
| **8** | **Notificaciones** | Bandeja de avisos para alumnos en `/notificaciones` y consola administrativa multisección (estudiantes, citas, notificaciones enviadas, comprobantes e historial de envíos de correo). | Ir a `/notificaciones` como alumno para ver avisos, o como Admin para ver la consola institucional con 5 pestañas de control. |

---

## 4. Guión de Presentación Recomendado (Paso a Paso)

Sigue este flujo durante la presentación para mostrar el trabajo conjunto de forma natural y fluida:

### Paso 1: Autenticación y Seguridad (Equipo 1)
1. Abre [http://localhost:5173/login](http://localhost:5173/login).
2. Explica que la plataforma cuenta con autenticación basada en **JSON Web Tokens (JWT)**, contraseñas hasheadas con BCrypt y autorización basada en roles.
3. Muestra los accesos rápidos en la parte inferior y haz clic en **"Alumno Regular (22280101)"**.

### Paso 2: Portal Institucional del Estudiante (Equipo 2)
1. Al ingresar, el sistema redirige automáticamente a `/alumno`.
2. Muestra los datos de **Ana Sofía Martínez López**: carrera (Sistemas), promedio (95.07), semestre actual y créditos.
3. En el menú lateral, abre **"Cárdex"** para ver las asignaturas cursadas con calificaciones reales provenientes de PostgreSQL.
4. Muestra la pestaña **"Horarios"** y cómo el portal integra en su menú los enlaces a los demás servicios escolares (Reinscripción, Pagos, Solicitudes y Notificaciones).

### Paso 3: Proceso de Reinscripción por Bloques (Equipo 3)
1. Haz clic en **"Reinscripción"** en el menú (o visita `/reinscripcion`).
2. Muestra que el turno está activo en el periodo `DEMO7` con una ventana de tiempo y 28 créditos permitidos.
3. Haz clic en **"¡Es tu turno! Elegir mi bloque"**.
4. Muestra la comparación visual de bloques:
   - **Bloque 7A (Matutino):** 7:00 a 14:00 h (30 lugares).
   - **Bloque 7B (Mixto):** 10:00 a 17:00 h (Últimos 3 lugares).
   - **Bloque 7C (Vespertino):** 14:00 a 21:00 h (25 lugares).
5. Selecciona el **Bloque 7A**, haz clic en **"Inscribirme en el Bloque 7A"** y confirma en el modal.
6. El sistema guarda la inscripción en la base de datos, reduce los cupos y marca el estatus como **"REINSCRITO"**.
7. *(Opcional)* Si se desea reiniciar el simulador en vivo, presiona **"Iniciar práctica"**.
8. Haz clic en **"Volver al portal"** para regresar a la vista del alumno.

### Paso 4: Adeudos, Referencias Bancarias y Solicitudes (Equipo 4 y Equipo 5)
1. Cierra sesión haciendo clic en el perfil del alumno (arriba a la derecha) -> **"Salir"**.
2. En `/login`, haz clic en el botón rápido **"Alumno con Adeudo (22280102)"** (Luis Fernando Hernández Gómez).
3. Entra a **Pagos** (`/pagos`): el sistema detecta de inmediato que Luis Fernando tiene un adeudo pendiente de **$2,850.00** por concepto de "Cuota de Reinscripción Semestral 2026-2".
4. Entra a **Solicitudes** (`/solicitudes`):
   - Muestra las tres opciones: Orden de pago, Solicitud de factura y Caso crítico.
   - Entra a **"Orden de pago"**: el sistema consulta sus adeudos con el servicio del Equipo 5.
   - Selecciona el adeudo y presiona **"Generar orden de pago"**.
   - Se genera una orden con **referencia bancaria oficial de 26 dígitos** y vigencia.
   - Vuelve al inicio de Solicitudes y entra a **"Caso crítico"**:
     - Asunto: `Solicitud de cambio de grupo por horario laboral`
     - Descripción: `Requiero cambio de la materia de Redes al turno matutino por motivos de empleo.`
     - Presiona **"Registrar caso"**. El sistema confirma el registro con folio.

### Paso 5: Coordinación Académica (Equipo 4)
1. Cierra sesión e ingresa como **"Coordinación"** (`coordinacion@toluca.tecnm.mx`).
2. El sistema redirige a `/coordinacion`.
3. Muestra la bandeja de coordinación académica:
   - El caso recién registrado por Luis Fernando aparece en tiempo real en la lista.
   - Se puede revisar el folio, fecha, asunto y dar seguimiento o respuesta.
   - También se pueden consultar las órdenes y solicitudes del alumnado.

### Paso 6: Gestión Financiera (Equipo 5)
1. En la barra superior (o cerrando sesión e ingresando como `finanzas@toluca.tecnm.mx`), ve a **Pagos** (`/pagos/finanzas`).
2. Muestra el panel de finanzas:
   - Resumen de ingresos, adeudos activos y referencias emitidas.
   - Módulo de conciliación bancaria para procesar los pagos realizados por los alumnos.

### Paso 7: Tablero de Reportes en Tiempo Real (Equipo 7)
1. Haz clic en **"Reportes"** en la barra superior (`/reportes`).
2. Destaca que la información proviene directamente de la base de datos PostgreSQL:
   - **Tarjetas de resumen:** Total de inscritos, meta institucional, porcentaje de avance general y alumnos con adeudos.
   - **Avance por carrera:** Métricas desglosadas (Sistemas, Industrial, etc.) con sus respectivas metas.
   - **Tabla de registros:** Búsqueda en tiempo real por nombre o número de control, y filtros por carrera y estado de pago (Conciliado / Adeudo).
3. Haz clic en **"Exportar CSV"**: el navegador descarga inmediatamente el archivo `reporte_inscripciones_YYYY-MM-DD.csv` con los datos filtrados.

### Paso 8: Consola de Notificaciones y Bitácora (Equipo 8 y Equipo 6)
1. Haz clic en **"Notificaciones"** en la barra superior (`/notificaciones`).
2. Muestra las pestañas de administración:
   - **Estudiantes:** Lista de alumnos con sus correos y teléfonos institucionales.
   - **Citas recibidas:** Horarios asignados de atención.
   - **Notificaciones:** Avisos registrados en el sistema.
   - **Comprobantes e Historial:** Basados en las tablas `comprobantes_pago` y `envios_correo` creadas por el esquema del Equipo 6.
   - Nota técnica: Si no hay servidor SMTP externo configurado, el sistema no truena; registra los avisos y marca el correo como `NO_CONFIGURADO` de forma segura.

---

## 5. Comandos Útiles para el Presentador

### Reiniciar la base de datos a su estado original
Si durante las pruebas o ensayos se modificaron datos y deseas que el sistema vuelva a estar como nuevo antes de pasar al frente:
```bash
docker compose down -v
docker compose up -d
```
En aproximadamente 15 segundos la base de datos volverá a estar inicializada con todos los periodos y alumnos limpios.

### Ver logs en caso de duda
```bash
# Ver logs del backend
docker logs -f inscripciones_backend

# Ver logs de la base de datos
docker logs -f inscripciones_db
```

### Probar salud del sistema desde consola
```bash
curl http://localhost:5173/actuator/health
# Debe responder: {"groups":["liveness","readiness"],"status":"UP"}
```
