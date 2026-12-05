package com.nube.inscripciones.pagos.service;

/**
 * Formato de la línea de captura (referencia bancaria) del módulo de Pagos: 20 dígitos.
 *
 * <pre>
 *  posiciones  1-10  número de control (solo dígitos, rellenado con ceros a la izquierda)
 *             11-17  id del adeudo (7 dígitos)
 *             18-19  consecutivo de la referencia para ese adeudo (01-99)
 *                20  dígito verificador (algoritmo de Luhn sobre los 19 anteriores)
 * </pre>
 *
 * Es numérica y de longitud par, por lo que el Code 128 del voucher del Equipo 4 usa el juego C.
 */
public final class LineaCaptura {

    public static final int LONGITUD = 20;
    public static final int MAX_CONSECUTIVO = 99;
    private static final int MAX_ADEUDO = 9_999_999;

    private LineaCaptura() {
    }

    public static String generar(String numeroControl, int idAdeudo, int consecutivo) {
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
            + String.format("%02d", consecutivo);
        return base + digitoVerificador(base);
    }

    /** Quita espacios y guiones que a veces trae el reporte del banco. */
    public static String normalizar(String valor) {
        return valor == null ? "" : valor.replaceAll("[\\s-]", "");
    }

    public static boolean formatoValido(String linea) {
        return linea != null && linea.length() == LONGITUD && linea.chars().allMatch(Character::isDigit);
    }

    public static boolean digitoValido(String linea) {
        return formatoValido(linea)
            && digitoVerificador(linea.substring(0, LONGITUD - 1)) == linea.charAt(LONGITUD - 1) - '0';
    }

    static int digitoVerificador(String base) {
        int suma = 0;
        boolean duplicar = true;
        for (int i = base.length() - 1; i >= 0; i--) {
            int d = base.charAt(i) - '0';
            if (duplicar) {
                d *= 2;
                if (d > 9) {
                    d -= 9;
                }
            }
            suma += d;
            duplicar = !duplicar;
        }
        return (10 - suma % 10) % 10;
    }
}
