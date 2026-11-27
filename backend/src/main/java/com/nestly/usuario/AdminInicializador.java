package com.nestly.usuario;

import com.nestly.comun.NestlyProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Al arrancar, da rol de administrador a las cuentas existentes cuyos correos
 * estén en NESTLY_ADMIN_EMAILS. Las cuentas nuevas con esos correos se crean ya como admin.
 */
@Component
public class AdminInicializador implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminInicializador.class);

    private final UsuarioRepository usuarios;
    private final NestlyProperties props;

    public AdminInicializador(UsuarioRepository usuarios, NestlyProperties props) {
        this.usuarios = usuarios;
        this.props = props;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (props.admin() == null || props.admin().emails() == null) {
            return;
        }
        for (String email : props.admin().emails()) {
            if (email.isBlank()) {
                continue;
            }
            usuarios.findByEmail(email.trim().toLowerCase()).ifPresent(u -> {
                if (u.getRol() != Usuario.Rol.ADMIN) {
                    u.setRol(Usuario.Rol.ADMIN);
                    log.info("Cuenta {} ahora es administradora", u.getEmail());
                }
            });
        }
    }
}
