package com.nestly.comun.seguridad;

import java.util.List;

import org.springframework.security.oauth2.jwt.Jwt;

/**
 * Quién está haciendo la petición, leído del token JWT.
 */
public record UsuarioActual(Long id, boolean esAdmin) {

    public static UsuarioActual de(Jwt jwt) {
        List<String> roles = jwt.getClaimAsStringList("roles");
        boolean admin = roles != null && roles.contains("ADMIN");
        return new UsuarioActual(Long.valueOf(jwt.getSubject()), admin);
    }

    /** El dueño de un recurso o un administrador pueden modificarlo. */
    public boolean puedeModificar(Long propietarioId) {
        return esAdmin || id.equals(propietarioId);
    }
}
