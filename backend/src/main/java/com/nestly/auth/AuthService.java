package com.nestly.auth;

import com.nestly.auth.AuthDtos.AuthResponse;
import com.nestly.auth.AuthDtos.LoginRequest;
import com.nestly.auth.AuthDtos.RegistroRequest;
import com.nestly.comun.NestlyProperties;
import com.nestly.comun.error.NestlyException;
import com.nestly.usuario.Usuario;
import com.nestly.usuario.UsuarioRepository;
import com.nestly.usuario.UsuarioResponse;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokens;
    private final NestlyProperties props;

    public AuthService(UsuarioRepository usuarios, PasswordEncoder passwordEncoder,
                       TokenService tokens, NestlyProperties props) {
        this.usuarios = usuarios;
        this.passwordEncoder = passwordEncoder;
        this.tokens = tokens;
        this.props = props;
    }

    @Transactional
    public AuthResponse registrar(RegistroRequest req) {
        String email = normalizarEmail(req.email());
        if (usuarios.existsByEmail(email)) {
            throw NestlyException.conflicto("Ya existe una cuenta con ese correo");
        }
        Usuario usuario = new Usuario(req.nombre().trim(), email,
                passwordEncoder.encode(req.password()), req.telefono());
        if (props.admin() != null && props.admin().esAdmin(email)) {
            usuario.setRol(Usuario.Rol.ADMIN);
        }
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

    private AuthResponse respuesta(Usuario usuario) {
        return new AuthResponse(tokens.generar(usuario), UsuarioResponse.de(usuario));
    }

    private static String normalizarEmail(String email) {
        return email.trim().toLowerCase();
    }
}
