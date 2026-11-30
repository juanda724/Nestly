package com.nestly.correo;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;

import com.nestly.comun.NestlyProperties;
import com.nestly.comun.NestlyProperties.Correo.Smtp;
import com.nestly.correo.EnviadorCorreos.Correo;
import org.junit.jupiter.api.Test;

class CorreoConfigTest {

    private static final Smtp GMAIL = new Smtp("smtp.gmail.com", 587, "cuenta@gmail.com", "abcd efgh ijkl mnop");
    private static final Smtp SIN_SMTP = new Smtp("", 587, "", "");

    private static EnviadorCorreos crear(Smtp smtp, String redirigirA, boolean exigirRedireccion) {
        var correo = new NestlyProperties.Correo("Nestly <cuenta@gmail.com>", "http://localhost:4200",
                "target/correos-prueba", smtp, redirigirA, exigirRedireccion);
        var props = new NestlyProperties(null, null, null, null, null, null, null, null, correo, null);
        return new CorreoConfig().enviadorCorreos(props);
    }

    @Test
    void sinSmtpLosCorreosSeGuardanComoArchivos() {
        assertThat(crear(SIN_SMTP, "", false)).isInstanceOf(EnviadorArchivo.class);
    }

    @Test
    void conSmtpSeEnvianDeVerdad() {
        assertThat(crear(GMAIL, "", false)).isInstanceOf(EnviadorSmtp.class);
    }

    @Test
    void enModoDemoSinRedireccionNoSeEnviaNadaReal() {
        assertThat(crear(GMAIL, "", true)).isInstanceOf(EnviadorArchivo.class);
    }

    @Test
    void conRedireccionTodoVaAUnaSolaDireccion() {
        assertThat(crear(GMAIL, "yo@gmail.com", true)).isInstanceOf(EnviadorRedirigido.class);
        assertThat(crear(GMAIL, " yo@gmail.com ", false)).isInstanceOf(EnviadorRedirigido.class);
    }

    @Test
    void laRedireccionCambiaElDestinatarioYLoAnotaEnElAsunto() {
        List<Correo> enviados = new ArrayList<>();
        EnviadorCorreos redirigido = new EnviadorRedirigido(enviados::add, "yo@gmail.com");

        redirigido.enviar(new Correo("demo@nestly.co", "Tu publicación vence", "texto", "<p>html</p>"));

        assertThat(enviados).singleElement().satisfies(c -> {
            assertThat(c.para()).isEqualTo("yo@gmail.com");
            assertThat(c.asunto()).isEqualTo("[Para demo@nestly.co] Tu publicación vence");
            assertThat(c.html()).isEqualTo("<p>html</p>");
        });
    }
}
