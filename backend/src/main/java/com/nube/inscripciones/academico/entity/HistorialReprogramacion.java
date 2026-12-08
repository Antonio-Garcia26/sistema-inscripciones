package com.nube.inscripciones.academico.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "historial_reprogramaciones")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HistorialReprogramacion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_reprogramacion")
    private Integer idReprogramacion;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_cita", nullable = false)
    private CitaReinscripcion cita;

    @Column(name = "fecha_inicio_anterior", nullable = false)
    private LocalDateTime fechaInicioAnterior;

    @Column(name = "fecha_fin_anterior", nullable = false)
    private LocalDateTime fechaFinAnterior;

    @Column(name = "fecha_inicio_nueva", nullable = false)
    private LocalDateTime fechaInicioNueva;

    @Column(name = "fecha_fin_nueva", nullable = false)
    private LocalDateTime fechaFinNueva;

    @Column(name = "motivo", nullable = false, columnDefinition = "TEXT")
    private String motivo;

    @Column(name = "usuario_autoriza", nullable = false, length = 80)
    private String usuarioAutoriza;

    @Column(name = "fecha_registro", nullable = false, insertable = false, updatable = false)
    private LocalDateTime fechaRegistro;
}
