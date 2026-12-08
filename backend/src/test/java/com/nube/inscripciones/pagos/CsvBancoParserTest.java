package com.nube.inscripciones.pagos;

import com.nube.inscripciones.pagos.service.CsvBancoParser;
import com.nube.inscripciones.pagos.service.PagosException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class CsvBancoParserTest {

    @Test
    void leeEncabezadoComillasYFormatosDeFecha() {
        String csv = """
            referencia,monto,fecha
            00222801020000001015,2850.00,2026-12-02
            00222801020000001015,"$2,850.00",2026-12-02 09:30

            00222801020000001015;2850,50;02/12/2026 10:15
            """;
        List<CsvBancoParser.Renglon> r = CsvBancoParser.leer(csv);
        assertEquals(3, r.size());
        assertEquals(new BigDecimal("2850.00"), r.get(1).monto());
        assertEquals(LocalDateTime.of(2026, 12, 2, 9, 30), r.get(1).fechaPago());
        assertEquals(new BigDecimal("2850.50"), r.get(2).monto());
        assertEquals(LocalDateTime.of(2026, 12, 2, 10, 15), r.get(2).fechaPago());
        assertNull(r.get(0).error());
        assertNull(r.get(0).folioBancario());
    }

    @Test
    void leeElFolioBancarioOpcional() {
        List<CsvBancoParser.Renglon> r = CsvBancoParser.leer(
            "referencia,monto,fecha,folio\n123,10,2026-12-02, BBVA-0001 \n123,10,2026-12-02,");
        assertEquals("BBVA-0001", r.get(0).folioBancario());
        assertNull(r.get(1).folioBancario());
    }

    @Test
    void marcaRenglonesInvalidosSinDetenerElArchivo() {
        List<CsvBancoParser.Renglon> r = CsvBancoParser.leer("123,abc,2026-12-02\n123,-5\n123,10,mañana");
        assertEquals(3, r.size());
        r.forEach(x -> assertNotNull(x.error()));
    }

    @Test
    void rechazaArchivoVacio() {
        assertThrows(PagosException.class, () -> CsvBancoParser.leer("referencia,monto,fecha\n"));
    }
}
