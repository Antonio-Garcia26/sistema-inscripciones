package com.nube.inscripciones.academico.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "cardex", uniqueConstraints = {
    @UniqueConstraint(name = "uq_cardex_intento", columnNames = {"numero_control", "id_materia", "id_periodo"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Cardex {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_cardex")
    private Integer idCardex;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "numero_control", nullable = false)
    private Alumno alumno;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_materia", nullable = false)
    private Materia materia;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_periodo", nullable = false)
    private Periodo periodo;

    @Column(name = "calificacion", nullable = false)
    private Integer calificacion;

    @Column(name = "oportunidad", nullable = false, length = 15)
    private String oportunidad;

    @Column(name = "acreditada", insertable = false, updatable = false)
    private Boolean acreditada;
}
