package com.nube.inscripciones.pagos.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;

/**
 * Lee el archivo del banco simulado. Formato esperado (encabezado opcional):
 *
 * <pre>
 * referencia,monto,fecha,folio
 * 00222801020000001010359304,2850.00,2026-12-02 10:15,BBVA-000123
 * </pre>
 *
 * La columna {@code folio} (folio u operación que asigna el banco) es opcional, igual que la fecha.
 *
 * Acepta coma o punto y coma como separador, campos entre comillas, montos con "$" y
 * fechas {@code yyyy-MM-dd[ HH:mm[:ss]]}, {@code yyyy-MM-ddTHH:mm[:ss]} o {@code dd/MM/yyyy[ HH:mm]}.
 */
public final class CsvBancoParser {

    public static final int MAX_RENGLONES = 5000;

    private static final List<DateTimeFormatter> FORMATOS_FECHA_HORA = List.of(
        DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"),
        DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"),
        DateTimeFormatter.ISO_LOCAL_DATE_TIME,
        DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss"),
        DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")
    );
    private static final List<DateTimeFormatter> FORMATOS_FECHA = List.of(
        DateTimeFormatter.ISO_LOCAL_DATE,
        DateTimeFormatter.ofPattern("dd/MM/yyyy")
    );

    /** Un renglón leído; {@code error} no es nulo cuando el renglón no se pudo interpretar. */
    public record Renglon(int numero, String lineaCaptura, BigDecimal monto, LocalDateTime fechaPago,
                          String folioBancario, String error) {}

    private CsvBancoParser() {
    }

    public static List<Renglon> leer(String contenido) {
        if (contenido == null || contenido.isBlank()) {
            throw PagosException.invalido("El archivo está vacío.");
        }
        String[] lineas = contenido.replace("﻿", "").split("\\r?\\n|\\r");
        List<Renglon> renglones = new ArrayList<>();
        int numero = 0;
        for (String linea : lineas) {
            numero++;
            if (linea.isBlank()) {
                continue;
            }
            char separador = linea.indexOf(';') >= 0 ? ';' : ',';
            List<String> campos = dividir(linea, separador);
            if (renglones.isEmpty() && esEncabezado(campos)) {
                continue;
            }
            renglones.add(interpretar(numero, campos));
            if (renglones.size() > MAX_RENGLONES) {
                throw PagosException.invalido("El archivo excede el máximo de " + MAX_RENGLONES + " renglones.");
            }
        }
        if (renglones.isEmpty()) {
            throw PagosException.invalido("El archivo no contiene movimientos.");
        }
        return renglones;
    }

    private static boolean esEncabezado(List<String> campos) {
        return !campos.isEmpty() && campos.get(0).chars().anyMatch(Character::isLetter);
    }

    private static Renglon interpretar(int numero, List<String> campos) {
        String linea = LineaCaptura.normalizar(campos.isEmpty() ? "" : campos.get(0));
        String folio = campos.size() > 3 ? folio(campos.get(3)) : null;
        if (campos.size() < 2) {
            return new Renglon(numero, linea, null, null, folio, "Se esperaban las columnas referencia, monto y fecha.");
        }
        BigDecimal monto = monto(campos.get(1));
        if (monto == null) {
            return new Renglon(numero, linea, null, null, folio, "Monto inválido: " + campos.get(1));
        }
        LocalDateTime fecha = null;
        if (campos.size() > 2 && !campos.get(2).isBlank()) {
            fecha = fecha(campos.get(2).trim());
            if (fecha == null) {
                return new Renglon(numero, linea, monto, null, folio, "Fecha inválida: " + campos.get(2));
            }
        }
        return new Renglon(numero, linea, monto, fecha, folio, null);
    }

    /** Folio del banco: se conserva tal cual (sin espacios a los lados), máximo 40 caracteres. */
    public static String folio(String texto) {
        if (texto == null || texto.isBlank()) {
            return null;
        }
        String limpio = texto.trim();
        return limpio.length() > 40 ? limpio.substring(0, 40) : limpio;
    }

    static BigDecimal monto(String texto) {
        String limpio = texto.replace("$", "").replace(" ", "").trim();
        if (limpio.contains(",") && limpio.contains(".")) {
            limpio = limpio.replace(",", "");
        } else if (limpio.contains(",")) {
            limpio = limpio.replace(',', '.');
        }
        try {
            BigDecimal valor = new BigDecimal(limpio);
            return valor.signum() > 0 && valor.scale() <= 2 ? valor.setScale(2) : null;
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    static LocalDateTime fecha(String texto) {
        for (DateTimeFormatter f : FORMATOS_FECHA_HORA) {
            try {
                return LocalDateTime.parse(texto, f);
            } catch (DateTimeParseException ignored) {
                // probar el siguiente formato
            }
        }
        for (DateTimeFormatter f : FORMATOS_FECHA) {
            try {
                return LocalDate.parse(texto, f).atStartOfDay();
            } catch (DateTimeParseException ignored) {
                // probar el siguiente formato
            }
        }
        return null;
    }

    private static List<String> dividir(String linea, char separador) {
        List<String> campos = new ArrayList<>();
        StringBuilder actual = new StringBuilder();
        boolean entreComillas = false;
        for (int i = 0; i < linea.length(); i++) {
            char c = linea.charAt(i);
            if (c == '"') {
                if (entreComillas && i + 1 < linea.length() && linea.charAt(i + 1) == '"') {
                    actual.append('"');
                    i++;
                } else {
                    entreComillas = !entreComillas;
                }
            } else if (c == separador && !entreComillas) {
                campos.add(actual.toString().trim());
                actual.setLength(0);
            } else {
                actual.append(c);
            }
        }
        campos.add(actual.toString().trim());
        return campos;
    }
}
