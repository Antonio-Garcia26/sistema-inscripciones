package com.nube.inscripciones.academico.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalTime;

@Entity
@Table(name = "bloques_horarios", uniqueConstraints = {
    @UniqueConstraint(name = "uq_bloque_tiempo", columnNames = {"hora_inicio", "hora_fin"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BloqueHorario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_bloque")
    private Integer idBloque;

    @Column(name = "hora_inicio", nullable = false)
    private LocalTime horaInicio;

    @Column(name = "hora_fin", nullable = false)
    private LocalTime horaFin;

    @Column(name = "turno", nullable = false, length = 15)
    private String turno;
}
