package com.nestly.auth;

import com.nestly.auth.AuthDtos.AuthResponse;
import com.nestly.auth.AuthDtos.LoginRequest;
import com.nestly.auth.AuthDtos.RegistroRequest;
import com.nestly.auth.google.VerificadorGoogle;
import com.nestly.auth.google.VerificadorGoogle.PerfilGoogle;
import com.nestly.comun.NestlyProperties;
import com.nestly.comun.error.NestlyException;
import com.nestly.usuario.Usuario;
import com.nestly.usuario.UsuarioRepository;
import com.nestly.usuario.UsuarioResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UsuarioRepository usuarios;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokens;
    private final NestlyProperties props;
    private final VerificadorGoogle google;

    public AuthService(UsuarioRepository usuarios, PasswordEncoder passwordEncoder,
                       TokenService tokens, NestlyProperties props, VerificadorGoogle google) {
        this.usuarios = usuarios;
        this.passwordEncoder = passwordEncoder;
        this.tokens = tokens;
        this.props = props;
        this.google = google;
    }

    @Transactional
    public AuthResponse registrar(RegistroRequest req) {
        String email = normalizarEmail(req.email());
        if (usuarios.existsByEmail(email)) {
            throw NestlyException.conflicto("Ya existe una cuenta con ese correo");
        }
        Usuario usuario = new Usuario(req.nombre().trim(), email,
                passwordEncoder.encode(req.password()), req.telefono());
        asignarRolInicial(usuario);
        usuarios.save(usuario);
        return respuesta(usuario);
    }

    @Transactional(readOnly = true)
    public AuthResponse iniciarSesion(LoginRequest req) {
        Usuario usuario = usuarios.findByEmail(normalizarEmail(req.email()))
                .filter(u -> u.getPasswordHash() != null)
                .filter(u -> passwordEncoder.matches(req.password(), u.getPasswordHash()))
                .orElseThrow(() -> NestlyException.noAutorizado("Correo o contraseña incorrectos"));
        return respuesta(usuario);
    }

    /**
     * Ingreso con Google. Busca la cuenta por el id de Google; si no existe, la vincula con una
     * cuenta que tenga el mismo correo (Google ya verificó que el correo es de la persona) o
     * crea una nueva.
     */
    @Transactional
    public AuthResponse iniciarSesionGoogle(String idToken) {
        if (!google.configurado()) {
            throw NestlyException.servicioNoDisponible("El inicio de sesión con Google no está disponible.");
        }
        PerfilGoogle perfil;
        try {
            perfil = google.verificar(idToken);
        } catch (JwtException e) {
            log.info("Token de Google rechazado: {}", e.getMessage());
            throw NestlyException.noAutorizado("No se pudo verificar la cuenta de Google. Intenta de nuevo.");
        }
        if (perfil.email() == null || !perfil.emailVerificado()) {
            throw NestlyException.noAutorizado("La cuenta de Google no tiene un correo verificado.");
        }

        String email = normalizarEmail(perfil.email());
        Usuario usuario = usuarios.findByGoogleId(perfil.id())
                .or(() -> usuarios.findByEmail(email).map(existente -> {
                    existente.vincularGoogle(perfil.id());
                    return existente;
                }))
                .orElseGet(() -> {
                    String nombre = perfil.nombre() == null || perfil.nombre().isBlank()
                            ? email.substring(0, email.indexOf('@'))
                            : perfil.nombre().trim();
                    Usuario nuevo = Usuario.desdeGoogle(nombre, email, perfil.id());
                    asignarRolInicial(nuevo);
                    return usuarios.save(nuevo);
                });
        return respuesta(usuario);
    }

    private void asignarRolInicial(Usuario usuario) {
        if (props.admin() != null && props.admin().esAdmin(usuario.getEmail())) {
            usuario.setRol(Usuario.Rol.ADMIN);
        }
    }

    private AuthResponse respuesta(Usuario usuario) {
        return new AuthResponse(tokens.generar(usuario), UsuarioResponse.de(usuario));
    }

    private static String normalizarEmail(String email) {
        return email.trim().toLowerCase();
    }
}
