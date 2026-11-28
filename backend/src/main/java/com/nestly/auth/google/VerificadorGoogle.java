package com.nestly.auth.google;

/**
 * Verifica el "ID token" que entrega Google al iniciar sesión en el navegador o en el celular.
 */
public interface VerificadorGoogle {

    /** false si no hay ningún Client ID de Google configurado (GOOGLE_CLIENT_IDS). */
    boolean configurado();

    /**
     * Valida firma, emisor, audiencia y vigencia del token.
     *
     * @throws org.springframework.security.oauth2.jwt.JwtException si el token no es válido
     */
    PerfilGoogle verificar(String idToken);

    /** Datos de la cuenta de Google que se usan en Nestly. */
    record PerfilGoogle(String id, String email, boolean emailVerificado, String nombre) {
    }
}
