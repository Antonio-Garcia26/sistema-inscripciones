package com.nube.inscripciones.academico.dto;

import java.time.LocalDateTime;

public record AsignarCitasRequest(
    Integer idPeriodo,
    LocalDateTime fechaInicio,
    Integer alumnosPorBloque
) {}