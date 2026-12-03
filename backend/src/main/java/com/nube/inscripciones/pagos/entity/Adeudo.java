package com.nube.inscripciones.pagos.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Tabla oficial {@code public.adeudos} (db/init/04_finanzas.sql, Equipo 6).
 * El diccionario de datos la asigna al módulo de Pagos / Finanzas.
 * {@code pagado = FALSE} bloquea la reinscripción mediante el trigger del Equipo 6.
 */
@Entity
@Table(name = "adeudos")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Adeudo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_adeudo")
    private Integer idAdeudo;

    @Column(name = "numero_control", nullable = false, length = 10)
    private String numeroControl;

    @Column(name = "area_origen", nullable = false, length = 30)
    private String areaOrigen;

    @Column(name = "concepto", nullable = false, length = 150)
    private String concepto;

    @Column(name = "monto", nullable = false, precision = 10, scale = 2)
    private BigDecimal monto;

    @Column(name = "pagado", nullable = false)
    private Boolean pagado;

    @Column(name = "fecha_registro", nullable = false, updatable = false)
    private LocalDateTime fechaRegistro;

    @Column(name = "fecha_liquidacion")
    private LocalDateTime fechaLiquidacion;
}
