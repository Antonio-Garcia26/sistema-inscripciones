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
| `pagos.movimiento_bancario` | Cada renglón del banco y su resultado de conciliación |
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

**20 dígitos numéricos.** Ejemplo: `00222801020000001015`

| Posiciones | Contenido |
| :---: | :--- |
| 1–10 | Número de control (solo dígitos, con ceros a la izquierda) |
| 11–17 | `id_adeudo` (7 dígitos) |
| 18–19 | Consecutivo de la referencia para ese adeudo (01–99) |
| 20 | Dígito verificador (algoritmo de Luhn sobre los 19 anteriores) |

> **Equipo 4:** es numérica y de longitud par, así que el Code 128 del voucher usa el juego C. El QR debe llevar la cadena tal cual.
> Para mostrarla en pantalla se recomienda agruparla de 4 en 4: `0022 2801 0200 0000 1015`.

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
| POST | `/conciliacion/manual` | Registra un pago suelto. Body: `{ "lineaCaptura", "monto", "fechaPago"? , "usuario"? }` |
| GET | `/conciliacion/lotes` | Historial de lotes (sin movimientos) |
| GET | `/conciliacion/lotes/{idLote}` | Lote con el resultado de cada renglón |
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
referencia,monto,fecha
00222801020000001015,2850.00,2026-12-02 10:15
```
- El encabezado es opcional. Se acepta `,` o `;` como separador y campos entre comillas (`"$2,850.00"`).
- Formatos de fecha: `yyyy-MM-dd`, `yyyy-MM-dd HH:mm[:ss]`, `yyyy-MM-ddTHH:mm[:ss]` y `dd/MM/yyyy[ HH:mm]`. Si viene sin fecha, se toma la hora de carga.
- Máximo 5000 renglones. Un renglón con error no detiene el archivo: se registra con su resultado.

### Reglas, en orden
| Resultado | Cuándo |
| :--- | :--- |
| `FORMATO_INVALIDO` | Monto o fecha ilegibles, referencia que no tiene 20 dígitos, fecha futura o anterior al día de emisión |
| `SIN_REFERENCIA` | El dígito verificador no cuadra o la referencia no la emitió el sistema |
| `DUPLICADO` | La referencia ya estaba conciliada o el adeudo ya estaba liquidado |
| `REFERENCIA_CANCELADA` | La referencia fue cancelada |
| `REFERENCIA_VENCIDA` | El pago se hizo **después** de la vigencia |
| `MONTO_DIFERENTE` | El monto no coincide exactamente |
| `CONCILIADO` | Todo coincide |

Al conciliar, en una sola transacción:
1. La referencia pasa a `CONCILIADO`, con fecha de pago, fecha de conciliación y folio `REC-AAAA-NNNNNN`.
2. El adeudo queda `pagado = TRUE` con `fecha_liquidacion` igual a la fecha de pago, y la reinscripción se desbloquea.
3. Si existía otra referencia `PENDIENTE` para el mismo adeudo, se cancela.

Una referencia que ya figura como `VENCIDO` **sí se concilia** si el banco reporta que se pagó dentro de su vigencia.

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
