package com.nestly.usuario;

import com.nestly.comun.error.NestlyException;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController {

    private final UsuarioRepository usuarios;

    public UsuarioController(UsuarioRepository usuarios) {
        this.usuarios = usuarios;
    }

    /** Perfil de quien tiene la sesión iniciada. */
    @GetMapping("/me")
    public UsuarioResponse yo(@AuthenticationPrincipal Jwt jwt) {
        return UsuarioResponse.de(buscar(jwt));
    }

    @PutMapping("/me")
    @Transactional
    public UsuarioResponse actualizar(@AuthenticationPrincipal Jwt jwt,
                                      @Valid @RequestBody ActualizarPerfilRequest req) {
        Usuario usuario = buscar(jwt);
        usuario.setNombre(req.nombre().trim());
        usuario.setTelefono(req.telefono());
        return UsuarioResponse.de(usuario);
    }

    private Usuario buscar(Jwt jwt) {
        return usuarios.findById(Long.valueOf(jwt.getSubject()))
                .orElseThrow(() -> NestlyException.noAutorizado("Tu sesión ya no es válida. Inicia sesión de nuevo."));
    }
}
