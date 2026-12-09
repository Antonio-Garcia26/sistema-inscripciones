package com.nube.inscripciones.pagos.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.InitializingBean;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.nio.charset.StandardCharsets;

/**
 * Crea (si no existen) las tablas propias del módulo de Pagos en el esquema {@code pagos}.
 *
 * Así el módulo funciona sin modificar {@code db/init/} (Equipo 6) ni la configuración global
 * (Equipo 1). Todas las sentencias son idempotentes: se pueden ejecutar en cada arranque.
 * La tabla {@code public.adeudos} sigue siendo la del script oficial {@code 04_finanzas.sql}.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PagosSchemaInitializer implements InitializingBean {

    static final String DDL = """
        CREATE SCHEMA IF NOT EXISTS pagos;

        CREATE SEQUENCE IF NOT EXISTS pagos.seq_folio_recibo START 1;

        CREATE TABLE IF NOT EXISTS pagos.referencia_pago (
            id_referencia      SERIAL PRIMARY KEY,
            id_adeudo          INTEGER NOT NULL REFERENCES public.adeudos(id_adeudo),
            numero_control     VARCHAR(10) NOT NULL REFERENCES public.alumnos(numero_control),
            linea_captura      VARCHAR(26) NOT NULL UNIQUE,
            monto              NUMERIC(10,2) NOT NULL,
            estatus            VARCHAR(15) NOT NULL DEFAULT 'PENDIENTE',
            fecha_emision      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            fecha_vencimiento  TIMESTAMP NOT NULL,
            fecha_pago         TIMESTAMP,
            fecha_conciliacion TIMESTAMP,
            folio_recibo       VARCHAR(20) UNIQUE,
            motivo_cancelacion VARCHAR(200),
            CONSTRAINT chk_ref_monto CHECK (monto > 0),
            CONSTRAINT chk_ref_estatus CHECK (estatus IN ('PENDIENTE', 'CONCILIADO', 'VENCIDO', 'CANCELADO')),
            CONSTRAINT chk_ref_vencimiento CHECK (fecha_vencimiento > fecha_emision),
            CONSTRAINT chk_ref_conciliado CHECK (
                estatus <> 'CONCILIADO'
                OR (fecha_pago IS NOT NULL AND fecha_conciliacion IS NOT NULL AND folio_recibo IS NOT NULL)
            )
        );

        CREATE UNIQUE INDEX IF NOT EXISTS uq_ref_pendiente_por_adeudo
            ON pagos.referencia_pago(id_adeudo) WHERE estatus = 'PENDIENTE';
        CREATE UNIQUE INDEX IF NOT EXISTS uq_ref_conciliada_por_adeudo
            ON pagos.referencia_pago(id_adeudo) WHERE estatus = 'CONCILIADO';
        CREATE INDEX IF NOT EXISTS idx_ref_alumno
            ON pagos.referencia_pago(numero_control, fecha_emision DESC);
        CREATE INDEX IF NOT EXISTS idx_ref_estatus
            ON pagos.referencia_pago(estatus, fecha_vencimiento);

        CREATE TABLE IF NOT EXISTS pagos.lote_conciliacion (
            id_lote        SERIAL PRIMARY KEY,
            origen         VARCHAR(10) NOT NULL,
            nombre_archivo VARCHAR(150),
            usuario        VARCHAR(60),
            fecha_carga    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            total          INTEGER NOT NULL DEFAULT 0,
            conciliados    INTEGER NOT NULL DEFAULT 0,
            rechazados     INTEGER NOT NULL DEFAULT 0,
            CONSTRAINT chk_lote_origen CHECK (origen IN ('CSV', 'MANUAL'))
        );

        CREATE TABLE IF NOT EXISTS pagos.movimiento_bancario (
            id_movimiento  SERIAL PRIMARY KEY,
            id_lote        INTEGER NOT NULL REFERENCES pagos.lote_conciliacion(id_lote) ON DELETE CASCADE,
            renglon        INTEGER NOT NULL,
            linea_captura  VARCHAR(40) NOT NULL,
            monto          NUMERIC(10,2),
            fecha_pago     TIMESTAMP,
            resultado      VARCHAR(20) NOT NULL,
            detalle        VARCHAR(200),
            id_referencia  INTEGER REFERENCES pagos.referencia_pago(id_referencia),
            folio_bancario           VARCHAR(40),
            numero_control_detectado VARCHAR(10),
            id_adeudo_detectado      INTEGER,
            revision                 VARCHAR(12),
            motivo_revision          VARCHAR(200),
            revisado_por             VARCHAR(60),
            fecha_revision           TIMESTAMP,
            CONSTRAINT chk_mov_resultado CHECK (resultado IN (
                'CONCILIADO', 'MONTO_DIFERENTE', 'SIN_REFERENCIA', 'DUPLICADO',
                'REFERENCIA_VENCIDA', 'REFERENCIA_CANCELADA', 'FORMATO_INVALIDO'
            ))
        );

        CREATE INDEX IF NOT EXISTS idx_mov_lote ON pagos.movimiento_bancario(id_lote, renglon);

        -- ---------------------------------------------------------------- v2 (revisión 1 del proyecto)
        -- Línea de captura de 26 dígitos: Módulo 97 con fecha límite e importe condensados.
        ALTER TABLE pagos.referencia_pago ALTER COLUMN linea_captura TYPE VARCHAR(26);
        ALTER TABLE pagos.referencia_pago DROP CONSTRAINT IF EXISTS chk_ref_linea_captura;
        UPDATE pagos.referencia_pago
           SET estatus = 'CANCELADO',
               motivo_cancelacion = 'Formato de referencia anterior (20 dígitos). Genera una nueva.'
         WHERE estatus = 'PENDIENTE' AND length(linea_captura) <> 26;
        ALTER TABLE pagos.referencia_pago
            ADD CONSTRAINT chk_ref_linea_captura CHECK (linea_captura ~ '^[0-9]{26}$') NOT VALID;

        -- Folio del banco, rastreo de pagos mal capturados y bandeja de correcciones.
        ALTER TABLE pagos.movimiento_bancario ADD COLUMN IF NOT EXISTS folio_bancario VARCHAR(40);
        ALTER TABLE pagos.movimiento_bancario ADD COLUMN IF NOT EXISTS numero_control_detectado VARCHAR(10);
        ALTER TABLE pagos.movimiento_bancario ADD COLUMN IF NOT EXISTS id_adeudo_detectado INTEGER;
        ALTER TABLE pagos.movimiento_bancario ADD COLUMN IF NOT EXISTS revision VARCHAR(12);
        ALTER TABLE pagos.movimiento_bancario ADD COLUMN IF NOT EXISTS motivo_revision VARCHAR(200);
        ALTER TABLE pagos.movimiento_bancario ADD COLUMN IF NOT EXISTS revisado_por VARCHAR(60);
        ALTER TABLE pagos.movimiento_bancario ADD COLUMN IF NOT EXISTS fecha_revision TIMESTAMP;
        ALTER TABLE pagos.movimiento_bancario DROP CONSTRAINT IF EXISTS chk_mov_revision;
        ALTER TABLE pagos.movimiento_bancario ADD CONSTRAINT chk_mov_revision
            CHECK (revision IS NULL OR revision IN ('PENDIENTE', 'CORREGIDO', 'DESCARTADO'));
        UPDATE pagos.movimiento_bancario SET revision = 'PENDIENTE'
         WHERE resultado <> 'CONCILIADO' AND revision IS NULL;
        CREATE INDEX IF NOT EXISTS idx_mov_folio_bancario
            ON pagos.movimiento_bancario(folio_bancario) WHERE folio_bancario IS NOT NULL;
        CREATE INDEX IF NOT EXISTS idx_mov_revision_pendiente
            ON pagos.movimiento_bancario(id_movimiento) WHERE revision = 'PENDIENTE';
        """;

    private final DataSource dataSource;

    @Override
    public void afterPropertiesSet() {
        ResourceDatabasePopulator populator =
            new ResourceDatabasePopulator(new ByteArrayResource(DDL.getBytes(StandardCharsets.UTF_8)));
        populator.setSqlScriptEncoding(StandardCharsets.UTF_8.name());
        populator.execute(dataSource);
        log.info("Esquema 'pagos' verificado/creado.");
    }
}
