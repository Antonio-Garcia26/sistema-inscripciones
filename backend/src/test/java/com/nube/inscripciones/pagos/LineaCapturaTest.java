package com.nube.inscripciones.pagos;

import com.nube.inscripciones.pagos.service.LineaCaptura;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

class LineaCapturaTest {

    private static final LocalDate LIMITE = LocalDate.of(2026, 12, 9);
    private static final BigDecimal MONTO = new BigDecimal("2850.00");

    private static String ejemplo() {
        return LineaCaptura.generar("22280102", 1, 1, LIMITE, MONTO);
    }

    @Test
    void generaVeintiseisDigitosConVerificadoresModulo97() {
        String linea = ejemplo();
        assertEquals(26, linea.length());
        assertTrue(linea.startsWith("0022280102" + "0000001" + "01" + "0721" + "1"));
        assertTrue(LineaCaptura.digitosValidos(linea));
    }

    @Test
    void fechaEImporteCondensados() {
        // (2026-2025)*372 + (12-1)*31 + (9-1) = 721
        assertEquals(721, LineaCaptura.fechaCondensada(LIMITE));
        // 285000 de derecha a izquierda * 7,3,1,7,3,1 = 0+0+0+35+24+2 = 61 -> 1
        assertEquals(1, LineaCaptura.importeCondensado(MONTO));
    }

    @Test
    void leeLosDatosParaRastrear() {
        LineaCaptura.Datos d = LineaCaptura.leer(ejemplo()).orElseThrow();
        assertEquals("22280102", d.numeroControl());
        assertEquals(1, d.idAdeudo());
        assertEquals(1, d.consecutivo());
        assertEquals(LIMITE, d.fechaLimite());
        assertTrue(LineaCaptura.importeCorresponde(d, MONTO));
        assertFalse(LineaCaptura.importeCorresponde(d, new BigDecimal("2800.00")));
        assertTrue(LineaCaptura.vigenteAl(d, LIMITE));
        assertFalse(LineaCaptura.vigenteAl(d, LIMITE.plusDays(1)));
    }

    @Test
    void detectaTodoErrorDeUnDigito() {
        String linea = ejemplo();
        for (int i = 0; i < linea.length(); i++) {
            for (char c = '0'; c <= '9'; c++) {
                if (c == linea.charAt(i)) {
                    continue;
                }
                String alterada = linea.substring(0, i) + c + linea.substring(i + 1);
                assertFalse(LineaCaptura.digitosValidos(alterada), "No detectó cambio en posición " + (i + 1));
            }
        }
    }

    @Test
    void detectaTodaTransposicionDeDigitosContiguos() {
        String linea = ejemplo();
        for (int i = 0; i + 1 < linea.length(); i++) {
            if (linea.charAt(i) == linea.charAt(i + 1)) {
                continue;
            }
            String alterada = linea.substring(0, i) + linea.charAt(i + 1) + linea.charAt(i) + linea.substring(i + 2);
            assertFalse(LineaCaptura.digitosValidos(alterada), "No detectó transposición en posición " + (i + 1));
        }
    }

    @Test
    void ignoraLetrasDelNumeroDeControlYNormaliza() {
        String linea = LineaCaptura.generar("C21280101", 15, 2, LIMITE, MONTO);
        assertTrue(linea.startsWith("0021280101000001502"));
        assertTrue(LineaCaptura.digitosValidos(linea));
        String conEspacios = linea.substring(0, 4) + " " + linea.substring(4, 10) + "-" + linea.substring(10);
        assertEquals(linea, LineaCaptura.normalizar(conEspacios));
    }

    @Test
    void rechazaFormatosInvalidos() {
        assertFalse(LineaCaptura.formatoValido("00222801020000001015"));
        assertTrue(LineaCaptura.leer("12345").isEmpty());
        assertThrows(IllegalArgumentException.class, () -> LineaCaptura.generar("22280102", 1, 100, LIMITE, MONTO));
        assertThrows(IllegalArgumentException.class, () -> LineaCaptura.generar("22280102", 1, 1, LocalDate.of(2024, 1, 1), MONTO));
    }
}
