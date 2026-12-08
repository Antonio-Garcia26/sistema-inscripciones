package com.nube.inscripciones.pagos.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Renglón reportado por el banco y su resultado de conciliación. Tabla {@code pagos.movimiento_bancario}. */
@Entity
@Table(name = "movimiento_bancario", schema = "pagos")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MovimientoBancario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_movimiento")
    private Integer idMovimiento;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_lote", nullable = false)
    private LoteConciliacion lote;

    @Column(name = "renglon", nullable = false)
    private Integer renglon;

    @Column(name = "linea_captura", nullable = false, length = 40)
    private String lineaCaptura;

    @Column(name = "monto", precision = 10, scale = 2)
    private BigDecimal monto;

    @Column(name = "fecha_pago")
    private LocalDateTime fechaPago;

    @Enumerated(EnumType.STRING)
    @Column(name = "resultado", nullable = false, length = 20)
    private ResultadoConciliacion resultado;

    @Column(name = "detalle", length = 200)
    private String detalle;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_referencia")
    private ReferenciaPago referencia;

    /** Folio u operación que asigna el banco; sirve para rastrear y detectar el mismo movimiento cargado dos veces. */
    @Column(name = "folio_bancario", length = 40)
    private String folioBancario;

    /** Datos leídos de la línea de captura aunque no se haya podido conciliar (rastreo). */
    @Column(name = "numero_control_detectado", length = 10)
    private String numeroControlDetectado;

    @Column(name = "id_adeudo_detectado")
    private Integer idAdeudoDetectado;

    /** Null si se concilió; PENDIENTE, CORREGIDO o DESCARTADO si requirió revisión de Finanzas. */
    @Enumerated(EnumType.STRING)
    @Column(name = "revision", length = 12)
    private EstatusRevision revision;

    @Column(name = "motivo_revision", length = 200)
    private String motivoRevision;

    @Column(name = "revisado_por", length = 60)
    private String revisadoPor;

    @Column(name = "fecha_revision")
    private LocalDateTime fechaRevision;
}
