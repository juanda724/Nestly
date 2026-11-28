package com.nestly.auth.google;

import java.util.Collection;
import java.util.List;
import java.util.Set;

import com.nestly.comun.NestlyProperties;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;

/**
 * Verifica los tokens de Google con las llaves públicas que Google publica (JWKS).
 * No requiere ningún secreto: basta con el Client ID, que es público.
 */
@Component
public class VerificadorGoogleJwks implements VerificadorGoogle {

    static final String URL_LLAVES = "https://www.googleapis.com/oauth2/v3/certs";
    private static final Set<String> EMISORES = Set.of("accounts.google.com", "https://accounts.google.com");

    private final JwtDecoder decodificador;

    public VerificadorGoogleJwks(NestlyProperties props) {
        List<String> clientIds = props.google() == null || props.google().clientIds() == null
                ? List.of()
                : props.google().clientIds().stream().map(String::trim).filter(id -> !id.isEmpty()).toList();
        if (clientIds.isEmpty()) {
            this.decodificador = null;
        } else {
            NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(URL_LLAVES).build();
            decoder.setJwtValidator(validador(clientIds));
            this.decodificador = decoder;
        }
    }

    /** Reglas que exige Google: vigencia, emisor de Google y que el token sea para esta aplicación. */
    static OAuth2TokenValidator<Jwt> validador(Collection<String> clientIds) {
        return new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefault(),
                new JwtClaimValidator<>("iss", (Object iss) -> iss != null && EMISORES.contains(iss.toString())),
                new JwtClaimValidator<>("aud", (Collection<?> aud) -> aud != null
                        && aud.stream().anyMatch(a -> clientIds.contains(String.valueOf(a)))));
    }

    @Override
    public boolean configurado() {
        return decodificador != null;
    }

    @Override
    public PerfilGoogle verificar(String idToken) {
        if (decodificador == null) {
            throw new IllegalStateException("El inicio de sesión con Google no está configurado");
        }
        return perfil(decodificador.decode(idToken));
    }

    static PerfilGoogle perfil(Jwt jwt) {
        Object verificado = jwt.getClaims().get("email_verified");
        boolean emailVerificado = Boolean.TRUE.equals(verificado) || "true".equals(String.valueOf(verificado));
        return new PerfilGoogle(jwt.getSubject(), jwt.getClaimAsString("email"), emailVerificado,
                jwt.getClaimAsString("name"));
    }
}
