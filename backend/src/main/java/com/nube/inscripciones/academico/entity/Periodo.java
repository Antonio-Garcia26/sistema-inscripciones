package com.nube.inscripciones.academico.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "periodos")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Periodo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_periodo")
    private Integer idPeriodo;

    @Column(name = "clave_periodo", nullable = false, unique = true, length = 10)
    private String clavePeriodo;

    @Column(name = "nombre", nullable = false, length = 60)
    private String nombre;

    @Column(name = "fecha_inicio", nullable = false)
    private LocalDate fechaInicio;

    @Column(name = "fecha_fin", nullable = false)
    private LocalDate fechaFin;

    @Column(name = "inicio_reinscripciones", nullable = false)
    private LocalDateTime inicioReinscripciones;

    @Column(name = "fin_reinscripciones", nullable = false)
    private LocalDateTime finReinscripciones;

    @Column(name = "estatus", nullable = false, length = 15)
    private String estatus;
}
