package com.nube.inscripciones.academico.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "horarios_grupo", uniqueConstraints = {
    @UniqueConstraint(name = "uq_grupo_dia_bloque", columnNames = {"id_grupo", "dia_semana", "id_bloque"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HorarioGrupo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_horario")
    private Integer idHorario;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_grupo", nullable = false)
    private Grupo grupo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_aula", nullable = false)
    private Aula aula;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_bloque", nullable = false)
    private BloqueHorario bloque;

    @Column(name = "dia_semana", nullable = false)
    private Integer diaSemana;
}
