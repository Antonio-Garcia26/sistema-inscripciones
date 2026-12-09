package com.nube.inscripciones.pagos;

import com.nube.inscripciones.pagos.service.LineaCaptura;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class LineaCapturaTest {

    @Test
    void generaVeinteDigitosConDigitoVerificadorValido() {
        String linea = LineaCaptura.generar("22280102", 1, 1);
        assertEquals("00222801020000001015", linea);
        assertTrue(LineaCaptura.formatoValido(linea));
        assertTrue(LineaCaptura.digitoValido(linea));
    }

    @Test
    void detectaDigitoVerificadorAlterado() {
        assertFalse(LineaCaptura.digitoValido("00222801020000001010"));
    }

    @Test
    void ignoraLetrasDelNumeroDeControl() {
        String linea = LineaCaptura.generar("C21280101", 15, 2);
        assertTrue(linea.startsWith("0021280101000001502"));
        assertTrue(LineaCaptura.digitoValido(linea));
    }

    @Test
    void normalizaEspaciosYGuiones() {
        assertEquals("00222801020000001015", LineaCaptura.normalizar(" 0022 2801-0200 0000 1015 "));
    }

    @Test
    void rechazaConsecutivoFueraDeRango() {
        assertThrows(IllegalArgumentException.class, () -> LineaCaptura.generar("22280102", 1, 100));
    }
}
