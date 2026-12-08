# API de Pagos (Equipo 5)

Módulo de adeudos, referencias de pago (línea de captura), conciliación bancaria y recibos.

- Backend: `backend/src/main/java/com/nube/inscripciones/pagos/`
- Frontend: `frontend/src/modules/pagos/` → rutas `/pagos`, `/pagos/finanzas`, `/pagos/recibo/:idReferencia`
- Todos los endpoints cuelgan de **`/api/pagos`**.

---

## 1. Datos

### Tabla oficial que usa el módulo
`public.adeudos` (script `db/init/04_finanzas.sql` del Equipo 6). El diccionario de datos la asigna a Pagos / Finanzas.

- `pagado = FALSE` **bloquea la reinscripción** (trigger `trg_detalle_inscripcion_concurrencia` del Equipo 6).
- Pagos pone `pagado = TRUE` y `fecha_liquidacion` al conciliar el pago. Así se libera al alumno, sin que otros módulos tengan que hacer nada.

### Tablas propias (esquema `pagos`)
El backend las crea al arrancar con `CREATE ... IF NOT EXISTS` (`pagos/config/PagosSchemaInitializer.java`). **No hay que tocar `db/init/` ni correr `docker compose down -v`.**

| Tabla | Para qué |
| :--- | :--- |
| `pagos.referencia_pago` | Cada línea de captura emitida para un adeudo, con su estatus, su vigencia y el folio del recibo |
| `pagos.lote_conciliacion` | Cada archivo del banco o captura manual procesada |
| `pagos.movimiento_bancario` | Cada renglón del banco: su resultado, el folio del banco, lo que se pudo rastrear (alumno/adeudo) y su revisión en la bandeja de correcciones |
| `pagos.seq_folio_recibo` | Secuencia para los folios `REC-AAAA-NNNNNN` |

Reglas en la base de datos: una sola referencia `PENDIENTE` y una sola `CONCILIADO` por adeudo. Toda referencia `CONCILIADO` tiene fecha de pago, fecha de conciliación y folio.

### Estatus de una referencia
| Estatus | Significado |
| :--- | :--- |
| `PENDIENTE` | Emitida y vigente. El alumno puede pagarla |
| `CONCILIADO` | El banco reportó el pago y coincidió. Tiene folio de recibo y el adeudo quedó liquidado |
| `VENCIDO` | Pasó su vigencia (7 días) sin pagarse. Al pedir referencia otra vez se emite una nueva |
| `CANCELADO` | Cancelada por Finanzas, o porque el adeudo se liquidó con otra referencia |

---

## 2. Formato de la línea de captura (referencia bancaria)

**26 dígitos numéricos**, con el mismo esquema que usan los bancos mexicanos para referencias de convenio (CIE / referencia "con fecha e importe"). Ejemplo: `00222801010000004020726796` (alumno 22280101, adeudo 4, consecutivo 02, vence el 14/12/2026, $120.00).

| Posiciones | Contenido |
| :---: | :--- |
| 1–10 | Número de control (solo dígitos, con ceros a la izquierda) |
| 11–17 | `id_adeudo` (7 dígitos) |
| 18–19 | Consecutivo de la referencia para ese adeudo (01–99) |
| 20–23 | **Fecha límite condensada** |
| 24 | **Importe condensado** |
| 25–26 | **Dígitos verificadores, módulo 97** (ISO 7064 MOD 97-10, el mismo que el IBAN) |

- **Fecha condensada** = `(año − 2025) × 372 + (mes − 1) × 31 + (día − 1)`. Ej.: 14/12/2026 → `0726`. La referencia vence ese día a las 23:59:59 (hora del centro de México).
- **Importe condensado:** los dígitos del monto en centavos, de derecha a izquierda, se multiplican por los pesos 7, 3, 1, 7, 3, 1…; la suma módulo 10 es el dígito. Ej.: $120.00 → `12000` → 0·7 + 0·3 + 0·1 + 2·7 + 1·3 = 17 → `7`.
- **Dígitos verificadores:** `98 − (base × 100 mod 97)` a dos dígitos. La referencia completa cumple `número mod 97 = 1`. Detecta el 100 % de los errores de un dígito y de las transposiciones de dígitos contiguos.

Con esto el banco (y nuestra validación de ventanilla) puede rechazar en el momento una referencia mal capturada, vencida o pagada con un importe distinto, **sin consultar la base de datos**.

> Las referencias del formato anterior (20 dígitos, Luhn) que seguían `PENDIENTE` se cancelan automáticamente al arrancar; el alumno solo pide una nueva. Las ya conciliadas no se tocan.

> **Equipo 4:** sigue siendo numérica y de longitud par, así que el Code 128 del voucher usa el juego C. El QR debe llevar la cadena tal cual.
> Para mostrarla en pantalla se recomienda agruparla de 4 en 4: `0022 2801 0100 0000 4020 7267 96`.

---

## 3. Endpoints

Los montos se devuelven en pesos (`monto`, decimal) y también en centavos (`montoCentavos`, entero), con `moneda: "MXN"`. Las fechas van en ISO local, hora del centro de México (`2026-12-02T21:33:52`).

### Alumno
| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| GET | `/alumnos/{numeroControl}/estado-cuenta` | Datos del alumno, adeudos pendientes (con su referencia vigente), adeudos liquidados, total pendiente e historial de referencias |
| GET | `/alumnos/{numeroControl}/tiene-adeudos` | **Para Reinscripción y Portal.** `{ numeroControl, tieneAdeudos, cantidad, montoPendiente }` |
| POST | `/referencias` | Emite la referencia de un adeudo. Body: `{ "numeroControl": "22280102", "idAdeudo": 1 }`. **Idempotente:** si ya hay una vigente, regresa la misma |
| GET | `/referencias/{idReferencia}/recibo` | Datos del recibo, solo si está `CONCILIADO` |

### Finanzas
| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| GET | `/adeudos?numeroControl=&pagado=` | Lista de adeudos (filtros opcionales) |
| POST | `/adeudos` | Registra un adeudo. Body: `{ "numeroControl", "concepto", "monto", "areaOrigen"? }` (`areaOrigen` por defecto es `RECURSOS_FINANCIEROS`) |
| GET | `/referencias?estatus=&numeroControl=` | Búsqueda de referencias |
| GET | `/referencias/{idReferencia}` | Detalle de una referencia |
| PATCH | `/referencias/{idReferencia}/cancelar` | Body: `{ "motivo": "..." }`. Solo si está `PENDIENTE` |
| POST | `/conciliacion/csv` | Concilia un archivo del banco. Body: `{ "nombreArchivo", "contenido" (texto del CSV), "usuario"? }` |
| POST | `/conciliacion/manual` | Registra un pago suelto. Body: `{ "lineaCaptura", "monto", "fechaPago"?, "folioBancario"?, "usuario"? }` |
| POST | `/conciliacion/validar` | **Validación de ventanilla**, no registra nada. Body: `{ "lineaCaptura", "monto"?, "fechaPago"? }`. Devuelve si los dígitos verificadores cuadran, el alumno/adeudo/fecha límite que contiene la línea, si el importe corresponde, si está vigente, la referencia registrada (si existe), `aceptable` y una lista de `observaciones` |
| GET | `/conciliacion/lotes` | Historial de lotes (sin movimientos) |
| GET | `/conciliacion/lotes/{idLote}` | Lote con el resultado de cada renglón |
| GET | `/conciliacion/revision` | **Bandeja de correcciones:** movimientos no conciliados pendientes de revisión |
| GET | `/conciliacion/movimientos/{id}/sugerencias` | Referencias candidatas para un movimiento, con `puntaje` (0–100) y `coincidencia` (por qué se sugiere) |
| POST | `/conciliacion/movimientos/{id}/corregir` | Aplica el pago a otra referencia. Body: `{ "idReferencia", "motivo", "usuario"? }`. El monto debe coincidir exactamente y el adeudo no debe estar liquidado |
| POST | `/conciliacion/movimientos/{id}/descartar` | Cierra el movimiento sin aplicarlo. Body: `{ "motivo", "usuario"? }` |
| GET | `/resumen` | **Para Reportes (Equipo 7).** Totales de adeudos, referencias por estatus y monto conciliado |

### Errores
Todas las respuestas de error tienen la forma:
```json
{ "status": 409, "error": "Conflict", "message": "El adeudo ya está liquidado." }
```
`400` datos inválidos · `404` alumno, adeudo o referencia inexistente · `409` el estado no permite la operación.

---

## 4. Conciliación bancaria

### Archivo del banco (CSV)
```csv
referencia,monto,fecha,folio
00222801010000004020726796,120.00,2026-12-07 10:15,BBVA-000123
```
- El encabezado es opcional. Se acepta `,` o `;` como separador y campos entre comillas (`"$2,850.00"`).
- Formatos de fecha: `yyyy-MM-dd`, `yyyy-MM-dd HH:mm[:ss]`, `yyyy-MM-ddTHH:mm[:ss]` y `dd/MM/yyyy[ HH:mm]`. Si viene sin fecha, se toma la hora de carga.
- **`folio`** (opcional, hasta 40 caracteres) es el número de operación o autorización del banco. Sirve para detectar un mismo pago cargado dos veces aunque venga en archivos distintos.
- Máximo 5000 renglones. Un renglón con error no detiene el archivo: se registra con su resultado.

### Reglas, en orden
| # | Resultado | Cuándo |
| :---: | :--- | :--- |
| 1 | `FORMATO_INVALIDO` | Monto o fecha ilegibles, o la referencia no tiene 26 dígitos |
| 2 | `SIN_REFERENCIA` | Los dígitos verificadores no cuadran (error de captura). Aun así se rastrea el alumno y adeudo que contiene la línea |
| 3 | `DUPLICADO` | El folio del banco se repite en el mismo archivo o ya se había cargado antes |
| 4 | `FORMATO_INVALIDO` | La fecha de pago es futura |
| 5 | `REFERENCIA_VENCIDA` / `MONTO_DIFERENTE` | **Validación de ventanilla:** se pagó después de la fecha límite condensada, o el importe no corresponde al importe condensado |
| 6 | `SIN_REFERENCIA` | La referencia no la emitió el sistema |
| 7 | `DUPLICADO` / `REFERENCIA_CANCELADA` | La referencia ya estaba conciliada, o fue cancelada |
| 8 | `FORMATO_INVALIDO` | El pago es anterior al día de emisión |
| 9 | `REFERENCIA_VENCIDA` | El pago se hizo **después** de la vigencia registrada |
| 10 | `MONTO_DIFERENTE` | El monto no coincide exactamente |
| 11 | `DUPLICADO` | El adeudo ya estaba liquidado con otra referencia |
| 12 | `CONCILIADO` | Todo coincide |

Al conciliar, en una sola transacción:
1. La referencia pasa a `CONCILIADO`, con fecha de pago, fecha de conciliación y folio `REC-AAAA-NNNNNN`.
2. El adeudo queda `pagado = TRUE` con `fecha_liquidacion` igual a la fecha de pago, y la reinscripción se desbloquea.
3. Si existía otra referencia `PENDIENTE` para el mismo adeudo, se cancela.

Una referencia que ya figura como `VENCIDO` **sí se concilia** si el banco reporta que se pagó dentro de su vigencia.

### Bandeja de correcciones (rastreo)
Todo movimiento que no se concilia queda con `revision = PENDIENTE`. Para cada uno, Finanzas ve qué alumno y adeudo se pudieron leer de la línea (`numeroControlDetectado`, `idAdeudoDetectado`) y pide sugerencias. El sistema busca referencias `PENDIENTE` o `VENCIDO` del mismo monto y las ordena por parecido:

| Puntaje | Coincidencia |
| :---: | :--- |
| 100 | Misma línea de captura |
| 95 | Dos dígitos contiguos invertidos, o un solo dígito distinto |
| 90 | Mismo alumno y mismo adeudo |
| 75 | Dos dígitos distintos |
| 70 | Mismo adeudo |
| 60 | Mismo alumno |

Al **corregir**, el pago se aplica a la referencia elegida igual que en una conciliación normal (recibo, adeudo liquidado, otras referencias canceladas) y el movimiento pasa a `CORREGIDO` con motivo, usuario y fecha. Al **descartar** (p. ej. pago devuelto o ajeno a la institución) pasa a `DESCARTADO`. Ambas acciones exigen un motivo y quedan registradas para auditoría.

---

## 5. Integración con otros equipos

| Equipo | Qué usar |
| :--- | :--- |
| 2 · Portal alumno | Enlace a `/pagos?nc={numeroControl}` o `GET /alumnos/{nc}/tiene-adeudos` |
| 3 · Reinscripción | `GET /alumnos/{nc}/tiene-adeudos` para avisar antes de armar la carga. El bloqueo real lo hace el trigger de BD |
| 4 · Solicitudes | Su interfaz `IntegracionSolicitudes` se cubre con: `adeudos()` → `estado-cuenta.adeudosPendientes`; `emitirReferencia()` → `POST /referencias` (`lineaCaptura`, `montoCentavos`, `moneda`, `fechaVencimiento`); `pagosConciliados()` → referencias `CONCILIADO` (el `idReferencia` es el id del pago para facturar). Pagos publicará el adaptador cuando esa interfaz esté en `main` |
| 7 · Reportes | `GET /resumen` y `GET /referencias?estatus=CONCILIADO` |
| 8 · Notificaciones | `GET /referencias/{id}/recibo` trae todo lo necesario para el PDF y el correo del comprobante |

### Seguridad (pendiente del Equipo 1)
Mientras `SecurityConfig` permita todo, los endpoints están abiertos. Cuando JWT esté en `main` se agregará `@PreAuthorize`: `ALUMNO` en estado de cuenta, emisión y recibo propios, y `FINANZAS`/`ADMIN` en adeudos, referencias y conciliación. La pantalla del alumno tomará el número de control del token en lugar de pedirlo.

---

## 6. Probar en local
```powershell
docker compose up -d db
```
```powershell
cd backend; .\mvnw.cmd spring-boot:run
```
Si tu Postgres está en otro puerto (por ejemplo 5433), antes define `$env:SPRING_DATASOURCE_URL='jdbc:postgresql://localhost:5433/inscripciones_db'`.

Con los datos de prueba del Equipo 6 ya existe el adeudo 1 del alumno `22280102` ($2,850.00). Flujo rápido:
1. `/pagos?nc=22280102` → **Generar referencia de pago**.
2. `/pagos/finanzas` → **Registrar un pago** con esa línea de captura y $2850.
3. Volver a `/pagos?nc=22280102` → el adeudo aparece liquidado y el recibo está disponible.
