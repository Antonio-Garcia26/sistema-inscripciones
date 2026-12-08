package com.nube.inscripciones.academico.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "reticula", uniqueConstraints = {
    @UniqueConstraint(name = "uq_carrera_materia", columnNames = {"id_carrera", "id_materia"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Reticula {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_reticula")
    private Integer idReticula;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_carrera", nullable = false)
    private Carrera carrera;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_materia", nullable = false)
    private Materia materia;

    @Column(name = "semestre_sugerido", nullable = false)
    private Integer semestreSugerido;

    @Column(name = "es_especialidad", nullable = false)
    private Boolean esEspecialidad;
}
