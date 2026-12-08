package com.nube.inscripciones.academico.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "seriacion_materias", uniqueConstraints = {
    @UniqueConstraint(name = "uq_seriacion", columnNames = {"id_carrera", "id_materia_objetivo", "id_materia_requisito"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SeriacionMateria {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_seriacion")
    private Integer idSeriacion;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_carrera", nullable = false)
    private Carrera carrera;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_materia_objetivo", nullable = false)
    private Materia materiaObjetivo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_materia_requisito", nullable = false)
    private Materia materiaRequisito;
}
