package com.nestly.auth.google;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

/**
 * Prueba las reglas de validación con tokens firmados por una llave generada aquí,
 * que hace las veces de las llaves de Google.
 */
class VerificadorGoogleJwksTest {

    private static final String CLIENT_ID = "cliente-web.apps.googleusercontent.com";

    private static NimbusJwtEncoder firmador;
    private static NimbusJwtDecoder decodificador;

    @BeforeAll
    static void preparar() throws Exception {
        KeyPairGenerator generador = KeyPairGenerator.getInstance("RSA");
        generador.initialize(2048);
        var par = generador.generateKeyPair();
        RSAKey llave = new RSAKey.Builder((RSAPublicKey) par.getPublic())
                .privateKey((RSAPrivateKey) par.getPrivate())
                .keyID("prueba")
                .build();
        firmador = new NimbusJwtEncoder(new ImmutableJWKSet<>(new JWKSet(llave)));
        decodificador = NimbusJwtDecoder.withPublicKey((RSAPublicKey) par.getPublic()).build();
        decodificador.setJwtValidator(VerificadorGoogleJwks.validador(List.of(CLIENT_ID)));
    }

    private static String token(String emisor, String audiencia, Instant vence, Object emailVerificado) {
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(emisor)
                .audience(List.of(audiencia))
                .subject("1234567890")
                .issuedAt(vence.minus(1, ChronoUnit.HOURS))
                .expiresAt(vence)
                .claim("email", "Ana.Gomez@gmail.com")
                .claim("email_verified", emailVerificado)
                .claim("name", "Ana Gómez")
                .build();
        JwsHeader cabecera = JwsHeader.with(SignatureAlgorithm.RS256).build();
        return firmador.encode(JwtEncoderParameters.from(cabecera, claims)).getTokenValue();
    }

    private static final Instant EN_UNA_HORA = Instant.now().plus(1, ChronoUnit.HOURS);

    @Test
    void aceptaUnTokenValidoYLeeElPerfil() {
        var jwt = decodificador.decode(token("https://accounts.google.com", CLIENT_ID, EN_UNA_HORA, true));
        var perfil = VerificadorGoogleJwks.perfil(jwt);
        assertThat(perfil.id()).isEqualTo("1234567890");
        assertThat(perfil.email()).isEqualTo("Ana.Gomez@gmail.com");
        assertThat(perfil.emailVerificado()).isTrue();
        assertThat(perfil.nombre()).isEqualTo("Ana Gómez");
    }

    @Test
    void aceptaElEmisorSinHttps() {
        decodificador.decode(token("accounts.google.com", CLIENT_ID, EN_UNA_HORA, true));
    }

    @Test
    void entiendeEmailVerifiedComoTexto() {
        var jwt = decodificador.decode(token("accounts.google.com", CLIENT_ID, EN_UNA_HORA, "false"));
        assertThat(VerificadorGoogleJwks.perfil(jwt).emailVerificado()).isFalse();
    }

    @Test
    void rechazaTokensDeOtraAplicacion() {
        assertThatThrownBy(() -> decodificador.decode(
                token("https://accounts.google.com", "otra-app.apps.googleusercontent.com", EN_UNA_HORA, true)))
                .isInstanceOf(JwtException.class);
    }

    @Test
    void rechazaOtrosEmisores() {
        assertThatThrownBy(() -> decodificador.decode(token("https://evil.example", CLIENT_ID, EN_UNA_HORA, true)))
                .isInstanceOf(JwtException.class);
    }

    @Test
    void rechazaTokensVencidos() {
        Instant hace2Horas = Instant.now().minus(2, ChronoUnit.HOURS);
        assertThatThrownBy(() -> decodificador.decode(
                token("https://accounts.google.com", CLIENT_ID, hace2Horas, true)))
                .isInstanceOf(JwtException.class);
    }
}
