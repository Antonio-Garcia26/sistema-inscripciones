# Instituto Tecnológico de Toluca (TecNM)
## Sistema Integral de Inscripciones y Reinscripciones por Bloques en la Nube
### Documento Oficial de Entrega y Participación de Equipos — Versión Final

---

## 1. Resumen Ejecutivo de la Solución
El sistema resuelve de manera integral y concurrente el proceso de reinscripción institucional del Instituto Tecnológico de Toluca. La plataforma opera bajo una arquitectura de microservicios contenerizada con **Docker Compose**, compuesta por:
- **Base de Datos Relacional**: PostgreSQL 17 con particionamiento lógico, triggers de concurrencia y auditoría.
- **Backend de Negocio**: Java 21 con Spring Boot 3, Spring Security, JWT y consultas optimizadas con JdbcClient.
- **Frontend SPA**: React 19 con Vite, Tailwind CSS y Nginx como proxy reverso de alto rendimiento.

El proceso de reinscripción está modelado **estrictamente por bloques académicos completos** (sin selección de materias aisladas), cubriendo la retícula oficial de las **6 carreras** en sus **9 semestres** y organizando la atención en un calendario escalonado de **2 días con slots de 20 minutos**.

---

## 2. Aportación Detallada por Equipo de Desarrollo

| Equipo | Módulo / Área | Componentes y Aportaciones Clave |
| :---: | :--- | :--- |
| **Equipo 1** | **Infraestructura, Seguridad & Auth** | - Arquitectura de seguridad con **Spring Security** y tokens **JWT** stateless.<br>- Cifrado robusto de contraseñas con **BCrypt**.<br>- Control de acceso por roles: `ROLE_ALUMNO`, `ROLE_COORDINADOR`, `ROLE_FINANZAS`, `ROLE_ADMIN`.<br>- Configuración del proxy reverso en **Nginx** para unificar frontend y backend bajo una sola IP/puerto.<br>- Directorio interactivo de acceso rápido en `/login` para demostración. |
| **Equipo 2** | **Portal Institucional del Alumno** | - Dashboard principal del estudiante (`/alumno`) con resumen de promedio general, créditos y semestre.<br>- Consulta de **Cárdex oficial** conectado a la base de datos con materias acreditadas.<br>- Integración del menú institucional con accesos a trámites y servicios escolares.<br>- Emisión y consulta de póliza de seguro y formato IMSS. |
| **Equipo 3** | **Motor de Reinscripción por Bloques** | - Modelado de reinscripción estrictamente por bloques (Bloques Matutino A, Mixto B y Vespertino C).<br>- Filtrado y detección automática de carrera y semestre del estudiante sin selectores manuales.<br>- Validación de reglas académicas: créditos permitidos (20 a 36 cr) y compatibilidad horaria.<br>- Control de cupos en tiempo real con aislamiento de concurrencia en PostgreSQL.<br>- Temporizador dinámico de ventana de 20 minutos por estudiante con estados `ABIERTA`, `PENDIENTE`, `FINALIZADA` o `VENCIDA`. |
| **Equipo 4** | **Solicitudes Escolares & Coordinación** | - Módulo de trámites para el estudiante (`/solicitudes`): Generación de órdenes de pago, solicitud de facturas con sello digital y registro de **Casos Críticos** con folio único.<br>- **Panel de Coordinación** (`/coordinacion`): Bandeja de atención a solicitudes de alumnos con seguimiento y resolución de incidencias.<br>- **Alta de Nuevos Alumnos**: Formulario oficial para que coordinadores y administradores registren nuevos estudiantes con activación inmediata de su turno de reinscripción. |
| **Equipo 5** | **Pagos & Gestión Financiera** | - Módulo de Finanzas (`/pagos` y `/pagos/finanzas`): Catálogo institucional de adeudos y cuotas semestrales.<br>- Generador de **Línea de Captura de 26 dígitos** con algoritmo de verificación bancaria.<br>- Estado de cuenta del alumno y bloqueo automático de reinscripción ante adeudos no liquidados.<br>- Módulo de **Conciliación Bancaria** para procesar archivos de movimientos bancarios y dispersión de pagos. |
| **Equipo 6** | **Base de Datos Compartida & Auditoría** | - Esquema relacional unificado en PostgreSQL (`01_catalogos.sql` a `11_reinscripcion.sql`).<br>- Triggers de integridad para actualización automática de kárdex, cupos y cálculo de promedios.<br>- Tablas de auditoría institucional (`bitacora_auditoria`) y control de transacciones concurrentes.<br>- Integración del script de inicialización automática `99_seed.sh`. |
| **Equipo 7** | **Tablero de Reportes y Analítica** | - Panel ejecutivo de métricas en tiempo real (`/reportes`): Total de alumnos inscritos vs. meta institucional y porcentaje de avance global.<br>- Desglose de demanda y ocupación por carrera (Sistemas, Industrial, Mecatrónica, TICs, Química, Gestión).<br>- Filtros dinámicos en vivo por carrera, estatus de pago y búsqueda por matrícula.<br>- Motor de **Exportación Oficial a CSV** para auditoría y archivo escolar. |
| **Equipo 8** | **Notificaciones & Comprobante Oficial** | - Bandeja de notificaciones y avisos escolares para el estudiante en `/notificaciones`.<br>- **Generador Vectorial de Horario Oficial en PDF**: Documento apaisado (Landscape Carta) con la cuadrícula semanal completa de clases (Lunes a Viernes), aulas, grupos, sello digital institucional y código de barras.<br>- Consola administrativa de notificaciones con control de estudiantes, citas e historial de envíos de correo con fallback seguro (`NO_CONFIGURADO`). |

---

## 3. Cobertura del Calendario Oficial de Demostración
El sistema cuenta con un catálogo completo de datos sembrados para evaluación:
- **117 bloques y 648 grupos** cubriendo los 9 semestres de las 6 carreras del ITT.
- **240 alumnos** distribuidos en 48 slots de 20 minutos (5 alumnos por slot) a lo largo del calendario de **Hoy y Mañana de 07:00 a 15:00 h**.
- **Contraseña universal**: `Demo1234!` para todas las cuentas.

---

## 4. Despliegue en la Máquina Virtual de Azure
Para desplegar esta versión final en Azure:

1. **Clonar el repositorio**:
   ```bash
   git clone https://github.com/Antonio-Garcia26/sistema-inscripciones.git
   cd sistema-inscripciones
   ```
2. **Crear el archivo de entorno**:
   ```bash
   cp .env.example .env
   ```
   En `.env`, configurar la IP pública de la VM en `CORS_ALLOWED_ORIGINS`:
   ```env
   CORS_ALLOWED_ORIGINS=http://localhost:5173,http://<IP_PUBLICA_AZURE>:5173
   ```
3. **Levantar los servicios**:
   ```bash
   docker compose up -d --build
   ```
4. Abrir en el navegador: `http://<IP_PUBLICA_AZURE>:5173`.
