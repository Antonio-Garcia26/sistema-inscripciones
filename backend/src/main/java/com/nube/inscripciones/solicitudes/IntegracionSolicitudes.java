package com.nube.inscripciones.solicitudes;

import java.time.OffsetDateTime;
import java.util.List;

/** Contrato con los módulos que son fuente de identidad, adeudos y pagos. */
public interface IntegracionSolicitudes {
    Alumno alumno(String usuario);
    List<Adeudo> adeudos(String alumnoId);
    List<Pago> pagosConciliados(String alumnoId);
    default boolean emisionDisponible() { return true; }
    default boolean facturacionDisponible() { return true; }

    /**
     * Confirma propiedad, elegibilidad y monto antes de emitir. Debe devolver la
     * misma referencia vigente ante reintentos de un mismo alumno y adeudo.
     */
    Referencia emitirReferencia(String alumnoId, String adeudoId);

    record Alumno(String id, String nombre, String matricula, String carrera,
                  String correo, String periodo, Integer semestre, String estatus) {
        public Alumno(String id, String nombre, String matricula, String carrera, String correo, String periodo) {
            this(id, nombre, matricula, carrera, correo, periodo, null, null);
        }
    }
    record Adeudo(String id, String concepto, long montoCentavos, String moneda) {}
    record Pago(String id, String concepto, long montoCentavos, String moneda) {}
    record Referencia(String lineaCaptura, long montoCentavos, String moneda,
                      OffsetDateTime venceEn) {}
}
