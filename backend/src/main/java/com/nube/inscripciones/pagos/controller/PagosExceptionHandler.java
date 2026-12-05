package com.nube.inscripciones.pagos.controller;

import com.nube.inscripciones.pagos.service.PagosException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Respuestas de error del módulo de Pagos: {@code {"status": 409, "error": "Conflict", "message": "..."}}.
 * Solo aplica a los controllers de este paquete (no interfiere con el manejo global del Equipo 1).
 */
@Slf4j
@RestControllerAdvice(basePackageClasses = PagosController.class)
public class PagosExceptionHandler {

    @ExceptionHandler(PagosException.class)
    public ResponseEntity<Map<String, Object>> negocio(PagosException ex) {
        return respuesta(ex.getStatus(), ex.getMessage());
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<Map<String, Object>> peticionInvalida(Exception ex) {
        return respuesta(HttpStatus.BAD_REQUEST, "La petición tiene un formato inválido.");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> integridad(DataIntegrityViolationException ex) {
        log.warn("Conflicto de datos en Pagos: {}", ex.getMostSpecificCause().getMessage());
        return respuesta(HttpStatus.CONFLICT, "La operación entra en conflicto con otra ya registrada. Intenta de nuevo.");
    }

    private static ResponseEntity<Map<String, Object>> respuesta(HttpStatus status, String mensaje) {
        Map<String, Object> cuerpo = new LinkedHashMap<>();
        cuerpo.put("status", status.value());
        cuerpo.put("error", status.getReasonPhrase());
        cuerpo.put("message", mensaje);
        return ResponseEntity.status(status).body(cuerpo);
    }
}
