package com.nestly.correo;

import java.nio.file.Path;
import java.util.Properties;

import com.nestly.comun.NestlyProperties;
import com.nestly.comun.NestlyProperties.Correo.Smtp;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSenderImpl;

@Configuration
public class CorreoConfig {

    private static final Logger log = LoggerFactory.getLogger(CorreoConfig.class);

    /**
     * - Sin SMTP_HOST: los correos se guardan como archivos para revisarlos.
     * - Con SMTP_HOST: se envían de verdad.
     * - Con CORREO_REDIRIGIR_A: todos llegan a esa dirección (pruebas).
     * - Modo demo (exigir-redireccion): con SMTP pero sin redirección, no se envía nada real,
     *   porque las cuentas de ejemplo usan direcciones que no son nuestras.
     */
    @Bean
    EnviadorCorreos enviadorCorreos(NestlyProperties props) {
        var correo = props.correo();
        Smtp smtp = correo.smtp();
        String redirigirA = correo.redirigirA() == null ? "" : correo.redirigirA().trim();
        EnviadorCorreos archivo = new EnviadorArchivo(Path.of(correo.carpetaPruebas()));
        String carpeta = Path.of(correo.carpetaPruebas()).toAbsolutePath().normalize().toString();

        if (smtp == null || !smtp.configurado()) {
            log.info("SMTP_HOST no está configurado: los correos se guardarán en {} en lugar de enviarse", carpeta);
            return redirigirA.isEmpty() ? archivo : new EnviadorRedirigido(archivo, redirigirA);
        }
        if (redirigirA.isEmpty() && correo.exigirRedireccion()) {
            log.warn("SMTP configurado, pero en este modo hay que definir CORREO_REDIRIGIR_A para enviar correos "
                    + "reales (las cuentas de ejemplo no son direcciones nuestras). Se guardarán en {}", carpeta);
            return archivo;
        }

        EnviadorCorreos smtpReal = new EnviadorSmtp(servidor(smtp), correo.remitente());
        log.info("Correos por SMTP: {}:{}{}", smtp.host(), smtp.puerto(),
                redirigirA.isEmpty() ? "" : " (todos redirigidos a " + redirigirA + ")");
        return redirigirA.isEmpty() ? smtpReal : new EnviadorRedirigido(smtpReal, redirigirA);
    }

    private static JavaMailSenderImpl servidor(Smtp smtp) {
        JavaMailSenderImpl servidor = new JavaMailSenderImpl();
        servidor.setHost(smtp.host());
        servidor.setPort(smtp.puerto());
        servidor.setUsername(smtp.usuario());
        // Gmail muestra la contraseña de aplicación en grupos de 4 con espacios: se aceptan con o sin ellos
        servidor.setPassword(smtp.clave() == null ? null : smtp.clave().replace(" ", ""));
        servidor.setDefaultEncoding("UTF-8");
        Properties ajustes = servidor.getJavaMailProperties();
        ajustes.put("mail.smtp.auth", String.valueOf(smtp.usuario() != null && !smtp.usuario().isBlank()));
        ajustes.put("mail.smtp.starttls.enable", "true");
        ajustes.put("mail.smtp.starttls.required", "true");
        ajustes.put("mail.smtp.connectiontimeout", "10000");
        ajustes.put("mail.smtp.timeout", "10000");
        ajustes.put("mail.smtp.writetimeout", "10000");
        return servidor;
    }
}
