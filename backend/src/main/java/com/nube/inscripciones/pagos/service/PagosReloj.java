package com.nube.inscripciones.pagos.service;

import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * Hora oficial del módulo (centro de México), igual en la laptop y en el contenedor de Azure (UTC).
 * Se puede reemplazar en pruebas.
 */
@Component
public class PagosReloj {

    public static final ZoneId ZONA = ZoneId.of("America/Mexico_City");

    private Clock clock = Clock.system(ZONA);

    public LocalDateTime ahora() {
        return LocalDateTime.now(clock);
    }

    void usar(Clock nuevo) {
        this.clock = nuevo;
    }
}
