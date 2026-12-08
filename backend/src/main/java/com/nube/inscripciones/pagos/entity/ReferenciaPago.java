package com.nube.inscripciones.pagos.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Referencia (línea de captura) emitida para pagar un adeudo. Tabla {@code pagos.referencia_pago}. */
@Entity
@Table(name = "referencia_pago", schema = "pagos")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReferenciaPago {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_referencia")
    private Integer idReferencia;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_adeudo", nullable = false)
    private Adeudo adeudo;

    @Column(name = "numero_control", nullable = false, length = 10)
    private String numeroControl;

    @Column(name = "linea_captura", nullable = false, unique = true, length = 20)
    private String lineaCaptura;

    @Column(name = "monto", nullable = false, precision = 10, scale = 2)
    private BigDecimal monto;

    @Enumerated(EnumType.STRING)
    @Column(name = "estatus", nullable = false, length = 15)
    private EstatusReferencia estatus;

    @Column(name = "fecha_emision", nullable = false)
    private LocalDateTime fechaEmision;

    @Column(name = "fecha_vencimiento", nullable = false)
    private LocalDateTime fechaVencimiento;

    @Column(name = "fecha_pago")
    private LocalDateTime fechaPago;

    @Column(name = "fecha_conciliacion")
    private LocalDateTime fechaConciliacion;

    @Column(name = "folio_recibo", unique = true, length = 20)
    private String folioRecibo;

    @Column(name = "motivo_cancelacion", length = 200)
    private String motivoCancelacion;

    public boolean estaVencida(LocalDateTime ahora) {
        return estatus == EstatusReferencia.PENDIENTE && ahora.isAfter(fechaVencimiento);
    }
}
