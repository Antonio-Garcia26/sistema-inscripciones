package com.nube.inscripciones.pagos.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/** Un archivo CSV del banco o una captura manual procesada. Tabla {@code pagos.lote_conciliacion}. */
@Entity
@Table(name = "lote_conciliacion", schema = "pagos")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoteConciliacion {

    public static final String ORIGEN_CSV = "CSV";
    public static final String ORIGEN_MANUAL = "MANUAL";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_lote")
    private Integer idLote;

    @Column(name = "origen", nullable = false, length = 10)
    private String origen;

    @Column(name = "nombre_archivo", length = 150)
    private String nombreArchivo;

    @Column(name = "usuario", length = 60)
    private String usuario;

    @Column(name = "fecha_carga", nullable = false)
    private LocalDateTime fechaCarga;

    @Column(name = "total", nullable = false)
    private Integer total;

    @Column(name = "conciliados", nullable = false)
    private Integer conciliados;

    @Column(name = "rechazados", nullable = false)
    private Integer rechazados;

    @Builder.Default
    @OneToMany(mappedBy = "lote", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("renglon ASC")
    private List<MovimientoBancario> movimientos = new ArrayList<>();
}
