package com.nestly.auth;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import com.nestly.comun.NestlyProperties;
import com.nestly.usuario.Usuario;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

/** Genera los tokens JWT que identifican al usuario en cada petición. */
@Service
public class TokenService {

    private final JwtEncoder encoder;
    private final NestlyProperties props;

    public TokenService(JwtEncoder encoder, NestlyProperties props) {
        this.encoder = encoder;
        this.props = props;
    }

    public String generar(Usuario usuario) {
        Instant ahora = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("nestly")
                .issuedAt(ahora)
                .expiresAt(ahora.plus(props.jwt().expiracionHoras(), ChronoUnit.HOURS))
                .subject(usuario.getId().toString())
                .claim("nombre", usuario.getNombre())
                .claim("roles", List.of(usuario.getRol().name()))
                .build();
        JwsHeader cabecera = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(cabecera, claims)).getTokenValue();
    }
}
