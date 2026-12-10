# Equipo 4 · Solicitudes y coordinación

Base de trabajo: commit `414b6892d154404ce19a8ea13193a14929fa59e5`. Rama de destino: `equipo-4-solicitudes`.

## Funcionalidades

- El alumno selecciona un adeudo y genera su orden de pago. La orden muestra la línea de captura, importe, moneda, vigencia en hora del centro de México, matrícula, nombre, carrera, correo institucional y periodo. El sistema conserva la información de la orden al emitirla. Los reintentos con la misma referencia recuperan la orden existente.
- El alumno registra una solicitud de factura para un pago conciliado de su cuenta. La solicitud guarda los datos fiscales, asigna un folio y evita duplicados por pago. El módulo registra la solicitud. La emisión y entrega del CFDI requieren el proceso institucional correspondiente.
- El alumno registra un caso crítico y recibe un folio. El coordinador puede iniciar la revisión y resolver el caso con una respuesta. El alumno consulta el estado y la respuesta. Una versión por caso impide que una actualización simultánea sobrescriba un cambio anterior.

## Archivos

| Acción | Ruta desde la raíz |
|---|---|
| Crear | `backend/src/main/java/com/nube/inscripciones/solicitudes/IntegracionSolicitudes.java` |
| Crear | `backend/src/main/java/com/nube/inscripciones/solicitudes/SolicitudesController.java` |
| Crear | `backend/src/main/java/com/nube/inscripciones/solicitudes/SolicitudesService.java` |
| Crear | `backend/src/main/java/com/nube/inscripciones/solicitudes/sql/01_solicitudes.sql` |
| Crear | `backend/src/main/java/com/nube/inscripciones/solicitudes/README.md` |
| Crear | `backend/src/test/java/com/nube/inscripciones/solicitudes/SolicitudesIntegrationTest.java` |
| Crear | `frontend/src/modules/solicitudes/Solicitudes.jsx` |
| Crear | `frontend/src/modules/solicitudes/Solicitudes.module.css` |
| Crear | `frontend/src/modules/solicitudes/servicio.js` |
| Crear | `frontend/src/modules/coordinacion/Coordinacion.jsx` |
| Modificar | `frontend/src/modules/solicitudes/routes.jsx` |
| Modificar | `frontend/src/modules/coordinacion/routes.jsx` |

Los dos archivos de rutas ya estaban importados por `App.jsx`. Cada archivo registra el componente correspondiente en la ruta original. El frontend usa el cliente compartido `apiFetch`. El backend usa el `JdbcTemplate` disponible con la configuración de datos existente. El CSS se aplica dentro de los módulos de solicitudes y coordinación. La entrega conserva los manifiestos, dependencias, configuración de seguridad y archivos de base de datos compartidos de la instantánea original.

## Contrato HTTP

Prefijo `/api/solicitudes`. La identidad viene del principal autenticado.

| Método y ruta relativa | Rol | Entrada y resultado |
|---|---|---|
| `GET /` (montado en `/api/solicitudes`) | `ALUMNO` | Perfil, adeudos, pagos conciliados, órdenes, facturas y casos propios. |
| `POST /ordenes` | `ALUMNO` | `adeudoId`. Devuelve la orden y su referencia. |
| `POST /facturas` | `ALUMNO` | `pagoId`, `rfc`, `razonSocial`, `codigoPostal`, `regimenFiscal`, `usoCfdi`, `correo`. Devuelve folio y estado. |
| `POST /casos` | `ALUMNO` | `asunto` y `descripcion`. Devuelve folio, estado y versión inicial. |
| `GET /coordinacion/casos` | `COORDINADOR` | Bandeja con los casos recibidos, en revisión y resueltos. |
| `PATCH /coordinacion/casos/{folio}` | `COORDINADOR` | `estado`, `version` y `respuesta` (obligatoria al resolver). Devuelve el caso actualizado. |

El importe se maneja como entero de centavos. La orden conserva un identificador de adeudo y la factura conserva un identificador de pago conciliado. `409` indica un conflicto de referencia, una factura duplicada o un cambio de caso con versión/estado desactualizado. Sin el adaptador de integración, las operaciones de alumno responden `503` una vez superada la autenticación.

## Dependencias con otros equipos

| Equipo | Acuerdo pendiente |
|---|---|
| 1 · Autenticación e infraestructura | Implementar el filtro JWT y confirmar que el principal identifica la cuenta y que sus autoridades son `ROLE_ALUMNO` y `ROLE_COORDINADOR`. La base `414b689` aún contiene la configuración provisional. |
| 2 · Portal del alumno | Confirmar la relación cuenta–alumno y la fuente del perfil. Se puede enlazar la ruta existente `/solicitudes` desde el portal cuando se acuerde la navegación. |
| 5 · Pagos | Conectar los adeudos del alumno, la validación previa de elegibilidad, los pagos conciliados y la referencia aceptada por la simulación bancaria. Para el mismo alumno y adeudo, el emisor debe devolver la misma referencia vigente al reintentar. El equipo 4 crea y conserva la orden y usa la referencia que reconoce el proceso de conciliación. |
| 6 · Datos compartidos | Revisar el SQL y decidir dónde registrar el script en el arranque oficial. Acordar los identificadores definitivos para las relaciones con alumno, adeudo y pago. Mientras se acuerda el diccionario, el módulo usa identificadores externos en un esquema PostgreSQL propio. |
| 7 · Reportes | Si el reporte de casos atendidos requiere estos datos, acordar una consulta o contrato de lectura con coordinación. |

La aplicación espera un bean de `IntegracionSolicitudes` que conecte esas fuentes. La implementación ficticia vive exclusivamente bajo `src/test`. El script SQL está dentro del módulo para revisión. Docker Compose en el commit base solo carga automáticamente los scripts publicados en `db/init/`. El equipo 6 debe acordar esa integración.

## Verificación realizada

| Prueba | Resultado |
|---|---|
| Empaquetado aislado de los dos módulos React con esbuild | Correcto. Se renderizaron ambas rutas con React y se probó el cliente HTTP con respuestas simuladas, incluido el envío JSON, el token ficticio y los mensajes de error. |
| Script y consultas extraídas del servicio Java en PGlite, PostgreSQL 17.5 | Correcto. Se verificó la orden sin duplicados, el aislamiento por alumno, la factura única, la restricción de código postal, las transiciones del caso y el bloqueo de versiones vencidas. |
| Compilación de `IntegracionSolicitudes.java` con JDK 21 | Correcto. |
| Validación de la configuración de Docker Compose con `.env.example` | Correcto. |
| `npm ci` y compilación con Vite del repositorio completo | Pendiente. La terminal no resolvió el registro npm y la caché carecía de paquetes fijados por el repositorio. |
| Maven, arranque en Docker e integración completa con Spring Boot | Pendiente. El wrapper no pudo obtener Maven y Docker Desktop no tenía un motor accesible. El entorno tampoco permitió abrir un servidor HTTP local para probar los clics en el navegador. |

## Cómo repetir las pruebas en macOS

Desde la raíz de una copia de trabajo, con acceso a los registros de npm y Maven:

```sh
(cd frontend && npm ci && npm run build)
docker compose --env-file .env.example config --quiet
```

Para la prueba de Spring Boot con PostgreSQL, abre Docker Desktop y ejecuta lo siguiente desde la raíz. Usa un contenedor descartable en un puerto local distinto del Compose del salón. Las cuentas, pagos y referencias usados en la prueba son ficticios.

```sh
(
  set -eu
  export JAVA_HOME="$(/usr/libexec/java_home -v 21)"
  export SPRING_DATASOURCE_URL=jdbc:postgresql://127.0.0.1:55434/solicitudes_prueba
  export SPRING_DATASOURCE_USERNAME=solicitudes_prueba
  export SPRING_DATASOURCE_PASSWORD=solo_pruebas_locales
  export SOLICITUDES_PROBAR_POSTGRES=1

  contenedor_prueba="$(docker run --rm -d -p 127.0.0.1:55434:5432 \
    -e POSTGRES_DB=solicitudes_prueba \
    -e POSTGRES_USER=solicitudes_prueba \
    -e POSTGRES_PASSWORD=solo_pruebas_locales postgres:17)"
  trap 'docker rm -f "$contenedor_prueba" >/dev/null 2>&1 || true' EXIT

  listo=0
  for intento in {1..30}; do
    if docker exec "$contenedor_prueba" pg_isready -h 127.0.0.1 \
      -U solicitudes_prueba -d solicitudes_prueba >/dev/null 2>&1; then
      listo=1
      break
    fi
    sleep 1
  done
  if [ "$listo" -ne 1 ]; then
    docker logs "$contenedor_prueba"
    exit 1
  fi

  docker exec -i "$contenedor_prueba" psql -v ON_ERROR_STOP=1 \
    -U solicitudes_prueba -d solicitudes_prueba \
    < backend/src/main/java/com/nube/inscripciones/solicitudes/sql/01_solicitudes.sql

  docker exec -i "$contenedor_prueba" psql -v ON_ERROR_STOP=1 \
    -U solicitudes_prueba -d solicitudes_prueba \
    < backend/src/main/java/com/nube/inscripciones/solicitudes/sql/02_horario_caso.sql

  cd backend
  sh ./mvnw -Dtest=SolicitudesIntegrationTest test
)
```

Si Homebrew instaló Java sin registrarlo en macOS, usa `export JAVA_HOME="$(brew --prefix openjdk@21)"`. Si el wrapper falla al descargar su distribución, prueba `mvn -Dtest=SolicitudesIntegrationTest test` con una instalación local de Maven y conserva el `pom.xml` original. Una vez conectados JWT, el adaptador y el esquema acordado, entra como alumno a `/solicitudes` y verifica los tres flujos. Luego entra como coordinador a `/coordinacion`, resuelve el caso y verifica la respuesta con la cuenta de alumno.

## Versión 2: interfaz y órdenes PDF

Las rutas de alumno y coordinación conservan los mismos endpoints y campos de la versión anterior. El portal separa los trámites, muestra actividad reciente y ofrece un historial filtrable. La factura se revisa en dos pasos. Coordinación incluye indicadores que filtran la bandeja, búsqueda y detalle del caso. Se muestran las fechas existentes del contrato. Cuando una etapa anterior no tiene una fecha registrada, la interfaz indica que se completó.

El componente React `Voucher.jsx` se usa en `/solicitudes`. La vista previa e impresión comparten el diseño del PDF. El botón de descarga crea un PDF local mediante `documentos/voucher.js`, sin modificar el backend, instalar paquetes compartidos ni llamar servicios externos. El logotipo horizontal se distribuye en su archivo institucional original. Fuente: [TecNM campus Gustavo A. Madero](https://gamadero.tecnm.mx/imagenes/header1/Logo%20TecNM%20mr.jpg). Las referencias de la demostración no son válidas para realizar pagos.

### Formato de referencia para revisar con el equipo 5

El QR contiene la línea de captura tal como llega en `referencia`, sin URL, datos personales ni prefijo. Code 128 representa el mismo dato y conserva ceros iniciales. El PDF admite referencias de 1 a 80 caracteres ASCII imprimibles. Las referencias numéricas de longitud par usan el juego C. Las otras usan el juego B. El módulo no convierte este formato provisional en un estándar de cobro. El equipo 5 debe confirmar longitud, caracteres y compatibilidad con su simulación antes de aceptar las órdenes como entradas bancarias.

El concepto del PDF se toma del adeudo correspondiente en el panel. Si una orden de historial ya no tiene su adeudo en la respuesta y el concepto no está disponible, aparece el identificador de adeudo. Para conservar el concepto histórico literal se necesita acordar su incorporación al contrato. No se registra un pago, se emite factura ni se incorporan canales de pago sin acuerdo con el equipo responsable.

## Actualización de diciembre · integración académica y citas de atención

- Adaptador académico de solo lectura para `public.alumnos`, `public.carreras`, `public.periodos` y `public.adeudos`, con los nombres de columnas de `init.sql`. El principal de Spring Security debe coincidir con el número de control o con el correo institucional de un único alumno. Los adeudos pendientes deben tener monto positivo y se convierten a centavos sin perder precisión.
- Se mantiene `IntegracionSolicitudes` para que pagos entregue la referencia, el vencimiento y el registro conciliado que corresponde al alumno. El adaptador académico no emite referencias ni interpreta un adeudo liquidado como un pago bancario habilitado para factura. El portal indica cuándo falta esa conexión.
- Las citas de atención se guardan en `solicitudes.caso_critico`. La agenda del equipo 4 no escribe en `public.citas_reinscripcion`.
- Coordinación asigna o reprograma un bloque futuro de 30 minutos en la zona `America/Mexico_City`. El folio se genera al registrar el caso. El alumno consulta la fecha asignada desde su historial. Dos casos no pueden tomar simultáneamente el mismo bloque para un mismo alumno o coordinador. El campo `version` impide sobrescribir cambios. La duración de 30 minutos es una decisión provisional del módulo de atención.
- Nuevo endpoint de coordinación `PATCH /api/solicitudes/coordinacion/casos/{folio}/horario`, con cuerpo `{"inicio":"2030-01-02T10:30","version":0}`. `inicio` se interpreta como hora local mexicana. La respuesta del caso añade `cita_inicio`.
- Para un despliegue nuevo, aplicar el `init.sql` académico aprobado y después `sql/01_solicitudes.sql` y `sql/02_horario_caso.sql`. Para una base que ya tiene la V2, aplicar únicamente `02_horario_caso.sql`. No ejecutar los scripts de forma automática sobre una base compartida.

### Verificación

`npm run lint` y `npm run build` pasaron. En el navegador, con datos ficticios, se verificaron el registro y folio del caso, la asignación y consulta de su horario, la vista previa del voucher y el envío de una solicitud de factura. Las tablas académicas relevantes y las migraciones del equipo pasaron en PostgreSQL 17.5 (PGlite), incluidos el rechazo de reservas simultáneas y de versiones desactualizadas.

Al cargar completo el `init.sql` recibido, PostgreSQL reportó que `v_cita` no es una variable escalar en `trg_fn_control_carga_academica` (alrededor de la línea 434). Para probar el equipo 4 se cargó el prefijo hasta antes de esa función. El SQL compartido se dejó intacto. La compilación completa del backend sigue pendiente porque Maven no pudo resolver Maven Central, y la validación con Docker requiere que arranque Docker Desktop. El arranque autenticado depende del proveedor de identidad del proyecto.
