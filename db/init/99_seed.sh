#!/usr/bin/env bash
# Ejecuta los datos de demostracion despues de todos los scripts de db/init.
# El directorio db/seed se monta en /seed (ver docker-compose.yml).
set -e

echo "==> Cargando datos de demostracion"
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f /seed/01_seed_datos.sql
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f /seed/02_usuarios_demo.sql
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f /seed/03_reinscripcion_demo.sql
echo "==> Datos de demostracion cargados"
