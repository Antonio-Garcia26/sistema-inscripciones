package com.nube.inscripciones.academico.dto;

import java.time.LocalDateTime;

public record ReprogramarCitaRequest(
    LocalDateTime nuevaFechaInicio,
    String motivo,
    String usuarioAutoriza
) {}