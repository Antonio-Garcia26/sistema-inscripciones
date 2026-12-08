package com.nube.inscripciones.academico.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "grupos", uniqueConstraints = {
    @UniqueConstraint(name = "uq_periodo_materia_grupo", columnNames = {"id_periodo", "id_materia", "clave_grupo"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Grupo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_grupo")
    private Integer idGrupo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_periodo", nullable = false)
    private Periodo periodo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_materia", nullable = false)
    private Materia materia;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_docente")
    private Docente docente;

    @Column(name = "clave_grupo", nullable = false, length = 10)
    private String claveGrupo;

    @Column(name = "cupo_maximo", nullable = false)
    private Integer cupoMaximo;

    @Column(name = "cupo_ocupado", nullable = false)
    private Integer cupoOcupado;

    @Column(name = "estatus", nullable = false, length = 15)
    private String estatus;
}
