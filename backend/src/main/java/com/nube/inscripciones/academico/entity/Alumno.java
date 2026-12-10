package com.nube.inscripciones.academico.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Table(name = "alumnos")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Alumno {

    @Id
    @Column(name = "numero_control", length = 10)
    private String numeroControl;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_carrera", nullable = false)
    private Carrera carrera;

    @Column(name = "nombre", nullable = false, length = 80)
    private String nombre;

    @Column(name = "apellido_paterno", nullable = false, length = 60)
    private String apellidoPaterno;

    @Column(name = "apellido_materno", length = 60)
    private String apellidoMaterno;

    @Column(name = "correo_institucional", nullable = false, unique = true, length = 100)
    private String correoInstitucional;

    @Column(name = "semestre_actual", nullable = false)
    private Integer semestreActual;

    @Column(name = "promedio_general", nullable = false, precision = 5, scale = 2)
    private BigDecimal promedioGeneral;

    @Column(name = "promedio_periodo_anterior", nullable = false, precision = 5, scale = 2)
    private BigDecimal promedioPeriodoAnterior;

    @Column(name = "creditos_acumulados", nullable = false)
    private Integer creditosAcumulados;

    @Column(name = "materias_reprobadas_pendientes", nullable = false)
    private Integer materiasReprobadasPendientes;

    @Column(name = "en_curso_especial", nullable = false)
    private Boolean enCursoEspecial;

    @Column(name = "estatus_academico", nullable = false, length = 20)
    private String estatusAcademico;
}
