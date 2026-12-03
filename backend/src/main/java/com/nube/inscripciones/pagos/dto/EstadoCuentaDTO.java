package com.nube.inscripciones.pagos.dto;

import java.math.BigDecimal;
import java.util.List;

/** Vista completa de Pagos para un alumno. */
public record EstadoCuentaDTO(
    AlumnoResumenDTO alumno,
    List<AdeudoDTO> adeudosPendientes,
    List<AdeudoDTO> adeudosLiquidados,
    BigDecimal totalPendiente,
    long totalPendienteCentavos,
    List<ReferenciaDTO> referencias
) {}
