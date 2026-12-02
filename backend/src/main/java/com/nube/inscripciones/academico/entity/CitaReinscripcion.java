package com.nube.inscripciones.academico.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "citas_reinscripcion", uniqueConstraints = {
    @UniqueConstraint(name = "uq_cita_alumno_periodo", columnNames = {"id_periodo", "numero_control"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CitaReinscripcion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_cita")
    private Integer idCita;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_periodo", nullable = false)
    private Periodo periodo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "numero_control", nullable = false)
    private Alumno alumno;

    @Column(name = "fecha_hora_inicio", nullable = false)
    private LocalDateTime fechaHoraInicio;

    @Column(name = "fecha_hora_fin", nullable = false)
    private LocalDateTime fechaHoraFin;

    @Column(name = "creditos_minimos", nullable = false)
    private Integer creditosMinimos;

    @Column(name = "creditos_maximos", nullable = false)
    private Integer creditosMaximos;

    @Column(name = "estatus", nullable = false, length = 20)
    private String estatus;

    @Column(name = "reprogramada", nullable = false)
    private Boolean reprogramada;
}
