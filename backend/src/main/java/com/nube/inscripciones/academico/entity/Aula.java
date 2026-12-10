package com.nube.inscripciones.academico.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "aulas", uniqueConstraints = {
    @UniqueConstraint(name = "uq_edificio_salon", columnNames = {"edificio", "salon"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Aula {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_aula")
    private Integer idAula;

    @Column(name = "edificio", nullable = false, length = 10)
    private String edificio;

    @Column(name = "salon", nullable = false, length = 20)
    private String salon;

    @Column(name = "capacidad_maxima", nullable = false)
    private Integer capacidadMaxima;
}
