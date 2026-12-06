# Portal del Estudiante - Frontend

Frontend SPA con React, Vite y Tailwind CSS. La aplicacion conserva los modulos de demostracion y utiliza rutas compatibles con el fallback de Nginx.

## Desarrollo local

Requiere Node.js 20.19 o posterior y npm:

```powershell
npm ci
npm run dev
```

Vite inicia en <http://localhost:5173>. Las solicitudes a `/api` se envian al backend Spring Boot en `http://localhost:8080` por defecto. Cambia `API_PROXY_TARGET` para apuntar el proxy de desarrollo a otra direccion.

## Produccion

```powershell
npm run build
npm run preview
```

La imagen Docker construye la SPA y la sirve con Nginx en el puerto 80. Nginx envia `/api/*` a un servicio Docker llamado `backend` en el puerto 8080. Configura `VITE_API_BASE_URL` al compilar si la API se sirve desde otra ruta.

## Docker independiente

Desde esta carpeta, construye y ejecuta solo el frontend:

```powershell
docker compose up --build -d
```

Abre <http://localhost:5173>. Para cambiar el puerto publicado, establece `FRONTEND_PORT` (por ejemplo, `$env:FRONTEND_PORT=5174`). Para detenerlo, ejecuta `docker compose down`.

El contenedor del frontend puede iniciar sin PostgreSQL ni el backend. Las solicitudes a `/api/*` seguiran necesitando el backend disponible.

Los datos que aparecen en los modulos actuales son ficticios. El cliente API se prepara para la integracion futura; las pantallas no consultan ni modifican todavia el backend ni PostgreSQL.
