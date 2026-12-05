package com.nube.inscripciones.academico.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "carreras")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Carrera {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_carrera")
    private Integer idCarrera;

    @Column(name = "clave_oficial", nullable = false, unique = true, length = 20)
    private String claveOficial;

    @Column(name = "nombre", nullable = false, length = 120)
    private String nombre;

    @Column(name = "siglas", nullable = false, unique = true, length = 10)
    private String siglas;

    @Column(name = "creditos_totales", nullable = false)
    private Integer creditosTotales;

    @Column(name = "activa", nullable = false)
    private Boolean activa;
}
