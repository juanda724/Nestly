package com.nestly.comun;

/** Reglas de validación compartidas. */
public final class Validaciones {

    /** Celular colombiano: 10 dígitos que empiezan por 3 (necesario para WhatsApp). */
    public static final String CELULAR = "^3\\d{9}$";

    public static final String CELULAR_MENSAJE =
            "Debe ser un celular colombiano de 10 dígitos que empiece por 3, sin espacios";

    private Validaciones() {
    }
}
