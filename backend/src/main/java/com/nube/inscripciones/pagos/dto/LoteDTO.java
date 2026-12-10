package com.nube.inscripciones.pagos.dto;

import java.time.LocalDateTime;
import java.util.List;

/** Resultado de procesar un archivo del banco o una captura manual. {@code movimientos} va vacío en listados. */
public record LoteDTO(
    Integer idLote,
    String origen,
    String nombreArchivo,
    String usuario,
    LocalDateTime fechaCarga,
    int total,
    int conciliados,
    int rechazados,
    List<MovimientoDTO> movimientos
) {}
