# Motor de reinscripción

El motor usa el reloj de PostgreSQL. La ventana abre a la hora de la cita y vence 20 minutos después. Agregar un grupo reserva su cupo hasta que se quita, vence la cita o se confirma la carga. Una carga confirmada conserva sus cupos.

## Integración

- `esquema.sql` contiene el esquema provisional. Aplícalo en una base de desarrollo antes de usar el módulo. El catálogo, los grupos, las citas, sus límites de créditos y el historial se deben poblar desde el módulo académico cuando se acuerde el esquema compartido.
- `cita.alumno` e `historial.alumno` deben contener la identidad estable que el backend entrega mediante `Principal.getName()`. Los endpoints requieren un principal. El JWT depende de la integración del equipo 1.
- Al agregar una materia se verifica el cupo, el máximo de créditos, que no esté seleccionada en otro grupo y que el historial permita cursarla. Al finalizar se exige el rango completo de créditos y se vuelve a verificar el historial. Si no existe registro en el historial, se considera primer intento.
- `horario` guarda una sesión por día (1 = lunes ... 6 = sábado) para cada grupo, con hora de inicio, hora de fin y aula. La API devuelve el horario de cada grupo y rechaza agregar un grupo cuyo horario se cruce con otro ya seleccionado. Si tu base ya tenía el esquema anterior, aplica solo el `CREATE TABLE reinscripcion.horario` de `esquema.sql`.
- La inscripción es **por bloques**. `bloque` y `bloque_grupo` definen paquetes de grupos (las materias del semestre) con horario ya armado. `POST /api/reinscripcion/{periodo}/bloques/{bloque}/inscribir` aplica a cada grupo del bloque las mismas reglas de agregar (ventana, cupo, cruce, créditos, historial) y finaliza la carga en una sola transacción: si un grupo falla, no se guarda nada. Si tu base ya tenía el esquema anterior, aplica los dos `CREATE TABLE` de `bloque` y `bloque_grupo` de `esquema.sql` y vuelve a cargar `demo.sql`.
- `bloque.semestre` y `cita.semestre` ligan cada bloque a un semestre de la retícula. El alumno solo ve e inscribe los bloques de su semestre (si alguno de los dos es NULL, no se filtra). Si tu base ya tenía el esquema anterior, ejecuta `ALTER TABLE reinscripcion.cita ADD COLUMN semestre smallint CHECK (semestre BETWEEN 1 AND 12);` y lo mismo para `reinscripcion.bloque`, y vuelve a cargar `demo.sql`.
- El alumno puede consultar su cita antes de que abra. La API devuelve la oferta editable únicamente durante la ventana.

| Método | Ruta |
| --- | --- |
| GET | `/api/reinscripcion/{periodo}` |
| PUT | `/api/reinscripcion/{periodo}/grupos/{grupo}` |
| DELETE | `/api/reinscripcion/{periodo}/grupos/{grupo}` |
| POST | `/api/reinscripcion/{periodo}/finalizar` |
| POST | `/api/reinscripcion/{periodo}/bloques/{bloque}/inscribir` |

La pantalla de React está en `/reinscripcion` y usa el cliente HTTP compartido.

## Pruebas con PostgreSQL

Usa una base desechable. Las pruebas crean citas y grupos de prueba en el esquema provisional.

```bash
psql "$REINSCRIPCION_TEST_PG_URL" -v ON_ERROR_STOP=1 \
  -f backend/src/main/java/com/nube/inscripciones/reinscripcion/esquema.sql
cd backend
REINSCRIPCION_PRUEBAS_POSTGRES=true bash mvnw -Dtest=ReinscripcionPostgresTests test
```

Configura `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` y `SPRING_DATASOURCE_PASSWORD` para apuntar a esa misma base. La prueba de concurrencia lanza 12 intentos simultáneos por un cupo y comprueba que solo uno lo obtiene.

## Demostración local sin inicio de sesión

El modo de demostración está desactivado por defecto. Para habilitarlo en Docker Compose, agrega al archivo local `.env`:

```dotenv
REINSCRIPCION_DEMO=true
BACKEND_BIND_ADDRESS=127.0.0.1
FRONTEND_BIND_ADDRESS=127.0.0.1
```

Con PostgreSQL activo y el esquema aplicado, carga los datos ficticios desde la raíz del proyecto:

```bash
docker compose exec -T db sh -ec 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -1' \
  < backend/src/main/java/com/nube/inscripciones/reinscripcion/demo.sql
docker compose up --build -d backend frontend
```

Abre `http://localhost:5173/reinscripcion`. Hay un periodo de práctica por semestre: `DEMO6`, `DEMO7` y `DEMO8`, cada uno con tres bloques armados con las materias de ese semestre de la retícula de Sistemas. Escribe el periodo y pulsa **Consultar**. **Iniciar práctica** abre una ventana de 20 minutos para la cuenta ficticia. **Nueva práctica** elimina la selección ficticia anterior y vuelve a abrir la ventana. Los demás periodos requieren la identidad del usuario autenticado.
