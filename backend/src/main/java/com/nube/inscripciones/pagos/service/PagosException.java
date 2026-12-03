package com.nube.inscripciones.pagos.service;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/** Error de negocio del módulo de Pagos con su código HTTP. */
@Getter
public class PagosException extends RuntimeException {

    private final HttpStatus status;

    public PagosException(HttpStatus status, String mensaje) {
        super(mensaje);
        this.status = status;
    }

    public static PagosException noEncontrado(String mensaje) {
        return new PagosException(HttpStatus.NOT_FOUND, mensaje);
    }

    public static PagosException invalido(String mensaje) {
        return new PagosException(HttpStatus.BAD_REQUEST, mensaje);
    }

    public static PagosException conflicto(String mensaje) {
        return new PagosException(HttpStatus.CONFLICT, mensaje);
    }
}
