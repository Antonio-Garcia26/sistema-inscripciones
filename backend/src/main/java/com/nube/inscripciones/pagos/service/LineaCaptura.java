package com.nube.inscripciones.pagos.service;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.util.Optional;

/**
 * Línea de captura (referencia bancaria) del módulo de Pagos, al estilo de los convenios de cobranza
 * de la banca mexicana ("Módulo 97 con fecha e importe condensados"): 26 dígitos.
 *
 * <pre>
 *  posiciones  1-10  número de control (solo dígitos, con ceros a la izquierda)   ┐
 *             11-17  id del adeudo                                               ├ rastreo
 *             18-19  consecutivo de la referencia para ese adeudo (01-99)        ┘
 *             20-23  fecha límite de pago condensada                             ┐ validación
 *                24  importe condensado                                          ┘ "de ventanilla"
 *             25-26  dígitos verificadores Módulo 97 (ISO 7064 MOD 97-10, como el IBAN)
 * </pre>
 *
 * Con solo la cadena (sin consultar la base de datos) se puede saber a quién pertenece, hasta cuándo
 * es válida y si el importe pagado corresponde; y cualquier error de un dígito o intercambio de dos
 * dígitos contiguos se detecta por los verificadores.
 */
public final class LineaCaptura {

    public static final int LONGITUD = 26;
    public static final int MAX_CONSECUTIVO = 99;
    /** Año base de la fecha condensada; con 4 dígitos alcanza hasta el año 2051. */
    public static final int ANIO_BASE = 2025;

    private static final int MAX_ADEUDO = 9_999_999;
    private static final int MAX_FECHA = 9_999;
    private static final int[] PESOS_IMPORTE = {7, 3, 1};
    private static final BigInteger NOVENTA_Y_SIETE = BigInteger.valueOf(97);

    /** Datos que viajan dentro de la línea de captura. */
    public record Datos(
        String numeroControl,
        int idAdeudo,
        int consecutivo,
        LocalDate fechaLimite,
        int importeCondensado
    ) {}

    private LineaCaptura() {
    }

    // ------------------------------------------------------------------ generación

    public static String generar(String numeroControl, int idAdeudo, int consecutivo,
                                 LocalDate fechaLimite, BigDecimal monto) {
        if (idAdeudo <= 0 || idAdeudo > MAX_ADEUDO) {
            throw new IllegalArgumentException("idAdeudo fuera de rango para la línea de captura: " + idAdeudo);
        }
        if (consecutivo < 1 || consecutivo > MAX_CONSECUTIVO) {
            throw new IllegalArgumentException("Se alcanzó el máximo de referencias para el adeudo " + idAdeudo);
        }
        String digitosControl = numeroControl == null ? "" : numeroControl.replaceAll("\\D", "");
        if (digitosControl.length() > 10) {
            digitosControl = digitosControl.substring(digitosControl.length() - 10);
        }
        String base = String.format("%10s", digitosControl).replace(' ', '0')
            + String.format("%07d", idAdeudo)
            + String.format("%02d", consecutivo)
            + String.format("%04d", fechaCondensada(fechaLimite))
            + importeCondensado(monto);
        return base + digitosVerificadores(base);
    }

    /**
     * Fecha condensada: días "de calendario de 31" desde el 1 de enero del año base.
     * {@code (año - 2025) * 372 + (mes - 1) * 31 + (día - 1)}.
     */
    public static int fechaCondensada(LocalDate fecha) {
        int valor = (fecha.getYear() - ANIO_BASE) * 372 + (fecha.getMonthValue() - 1) * 31 + (fecha.getDayOfMonth() - 1);
        if (valor < 0 || valor > MAX_FECHA) {
            throw new IllegalArgumentException("Fecha fuera del rango de la línea de captura: " + fecha);
        }
        return valor;
    }

    static Optional<LocalDate> fechaDesdeCondensada(int valor) {
        try {
            return Optional.of(LocalDate.of(ANIO_BASE + valor / 372, (valor % 372) / 31 + 1, valor % 31 + 1));
        } catch (DateTimeException ex) {
            return Optional.empty();
        }
    }

    /**
     * Importe condensado: los dígitos del importe en centavos, de derecha a izquierda, se multiplican
     * por 7, 3, 1, 7, 3, 1… y se toma la suma módulo 10.
     */
    public static int importeCondensado(BigDecimal monto) {
        String centavos = monto.setScale(2).movePointRight(2).toBigIntegerExact().toString();
        int suma = 0;
        for (int i = 0; i < centavos.length(); i++) {
            int digito = centavos.charAt(centavos.length() - 1 - i) - '0';
            suma += digito * PESOS_IMPORTE[i % PESOS_IMPORTE.length];
        }
        return suma % 10;
    }

    /** ISO 7064 MOD 97-10: dos dígitos tales que (base · 100 + dv) mod 97 = 1. */
    static String digitosVerificadores(String base) {
        int resto = new BigInteger(base).multiply(BigInteger.valueOf(100)).mod(NOVENTA_Y_SIETE).intValue();
        return String.format("%02d", 98 - resto);
    }

    // ------------------------------------------------------------------ validación

    /** Quita espacios y guiones que a veces trae el reporte del banco o la captura manual. */
    public static String normalizar(String valor) {
        return valor == null ? "" : valor.replaceAll("[\\s-]", "");
    }

    public static boolean formatoValido(String linea) {
        return linea != null && linea.length() == LONGITUD && linea.chars().allMatch(Character::isDigit);
    }

    public static boolean digitosValidos(String linea) {
        return formatoValido(linea) && new BigInteger(linea).mod(NOVENTA_Y_SIETE).intValue() == 1;
    }

    /**
     * Extrae los datos de la línea. Funciona aunque los verificadores no cuadren (sirve para rastrear
     * a quién pertenece un pago mal capturado); devuelve vacío si no tiene el formato de 26 dígitos.
     */
    public static Optional<Datos> leer(String linea) {
        if (!formatoValido(linea)) {
            return Optional.empty();
        }
        String nc = linea.substring(0, 10).replaceFirst("^0+(?=\\d{8})", "");
        int idAdeudo = Integer.parseInt(linea.substring(10, 17));
        int consecutivo = Integer.parseInt(linea.substring(17, 19));
        Optional<LocalDate> fecha = fechaDesdeCondensada(Integer.parseInt(linea.substring(19, 23)));
        if (fecha.isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(new Datos(nc, idAdeudo, consecutivo, fecha.get(), linea.charAt(23) - '0'));
    }

    /** Validación "de ventanilla": ¿el importe pagado produce el mismo importe condensado? */
    public static boolean importeCorresponde(Datos datos, BigDecimal monto) {
        return datos.importeCondensado() == importeCondensado(monto);
    }

    /** Validación "de ventanilla": ¿se pagó a más tardar en la fecha límite que viene en la línea? */
    public static boolean vigenteAl(Datos datos, LocalDate fechaPago) {
        return !fechaPago.isAfter(datos.fechaLimite());
    }
}
