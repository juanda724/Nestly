package com.nestly.correo;

/**
 * Envía correos electrónicos. Hay dos implementaciones:
 * {@link EnviadorSmtp} (envío real) y {@link EnviadorArchivo} (guarda el correo en un archivo, para pruebas).
 */
public interface EnviadorCorreos {

    /**
     * @throws CorreoNoEnviadoException si el correo no se pudo enviar
     */
    void enviar(Correo correo);

    record Correo(String para, String asunto, String texto, String html) {
    }

    class CorreoNoEnviadoException extends RuntimeException {
        public CorreoNoEnviadoException(String mensaje, Throwable causa) {
            super(mensaje, causa);
        }
    }
}
