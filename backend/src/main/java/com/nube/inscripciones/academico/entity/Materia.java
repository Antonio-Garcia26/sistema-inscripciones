package com.nube.inscripciones.academico.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "materias")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Materia {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_materia")
    private Integer idMateria;

    @Column(name = "clave_materia", nullable = false, unique = true, length = 15)
    private String claveMateria;

    @Column(name = "nombre", nullable = false, length = 120)
    private String nombre;

    @Column(name = "creditos", nullable = false)
    private Integer creditos;
}
