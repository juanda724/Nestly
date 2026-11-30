package com.nestly.correo;

import java.nio.charset.StandardCharsets;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;

/** Envío real por SMTP (Gmail, Brevo, etc.). */
public class EnviadorSmtp implements EnviadorCorreos {

    private final JavaMailSender servidor;
    private final String remitente;

    public EnviadorSmtp(JavaMailSender servidor, String remitente) {
        this.servidor = servidor;
        this.remitente = remitente;
    }

    @Override
    public void enviar(Correo correo) {
        try {
            MimeMessage mensaje = servidor.createMimeMessage();
            // multipart: el cliente de correo muestra la versión HTML o, si no puede, la de texto
            MimeMessageHelper ayudante = new MimeMessageHelper(mensaje, true, StandardCharsets.UTF_8.name());
            ayudante.setFrom(remitente);
            ayudante.setTo(correo.para());
            ayudante.setSubject(correo.asunto());
            ayudante.setText(correo.texto(), correo.html());
            servidor.send(mensaje);
        } catch (MessagingException | MailException e) {
            throw new CorreoNoEnviadoException("No se pudo enviar el correo a " + correo.para(), e);
        }
    }
}
