package com.nestly.auth;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import com.nestly.auth.google.VerificadorGoogle;
import com.nestly.auth.google.VerificadorGoogle.PerfilGoogle;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

/** El verificador de Google se reemplaza por un simulador; su validación real se prueba aparte. */
@SpringBootTest
@ActiveProfiles("test")
class InicioSesionGoogleTest {

    @Autowired
    WebApplicationContext contexto;

    @MockitoBean
    VerificadorGoogle google;

    MockMvc mvc;

    @BeforeEach
    void preparar() {
        mvc = MockMvcBuilders.webAppContextSetup(contexto).apply(springSecurity()).build();
        when(google.configurado()).thenReturn(true);
    }

    private ResultActions ingresarConGoogle() throws Exception {
        return mvc.perform(post("/api/auth/google")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"idToken\": \"token-de-google\"}"));
    }

    private void googleDevuelve(String id, String email, boolean verificado, String nombre) {
        when(google.verificar(anyString())).thenReturn(new PerfilGoogle(id, email, verificado, nombre));
    }

    @Test
    void creaLaCuentaLaPrimeraVezYLaReutilizaDespues() throws Exception {
        String id = UUID.randomUUID().toString();
        String email = "nuevo-" + id + "@gmail.com";
        googleDevuelve(id, email, true, "Carlos Pérez");

        Integer primera = JsonPath.read(ingresarConGoogle()
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.usuario.nombre").value("Carlos Pérez"))
                .andExpect(jsonPath("$.usuario.email").value(email))
                .andReturn().getResponse().getContentAsString(), "$.usuario.id");

        Integer segunda = JsonPath.read(ingresarConGoogle().andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(), "$.usuario.id");

        org.assertj.core.api.Assertions.assertThat(segunda).isEqualTo(primera);
    }

    @Test
    void vinculaUnaCuentaExistenteConElMismoCorreo() throws Exception {
        String email = "existente-" + UUID.randomUUID() + "@gmail.com";
        Integer idLocal = JsonPath.read(mvc.perform(post("/api/auth/registro")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre": "Ana", "email": "%s", "password": "clave-segura-123"}""".formatted(email)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.usuario.id");

        // Google entrega el correo con mayúsculas: debe reconocerse igual
        googleDevuelve(UUID.randomUUID().toString(), email.toUpperCase(), true, "Ana G.");
        ingresarConGoogle()
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.usuario.id").value(idLocal))
                .andExpect(jsonPath("$.usuario.nombre").value("Ana"));

        // La contraseña sigue funcionando
        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "%s", "password": "clave-segura-123"}""".formatted(email)))
                .andExpect(status().isOk());
    }

    @Test
    void unaCuentaCreadaConGoogleNoTieneContrasena() throws Exception {
        String email = "solo-google-" + UUID.randomUUID() + "@gmail.com";
        googleDevuelve(UUID.randomUUID().toString(), email, true, null);
        ingresarConGoogle()
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.usuario.nombre").value(email.substring(0, email.indexOf('@'))));

        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "%s", "password": "cualquier-cosa"}""".formatted(email)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void rechazaCorreosNoVerificados() throws Exception {
        googleDevuelve(UUID.randomUUID().toString(), "sin-verificar@gmail.com", false, "X");
        ingresarConGoogle()
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("La cuenta de Google no tiene un correo verificado."));
    }

    @Test
    void rechazaTokensInvalidos() throws Exception {
        when(google.verificar(anyString())).thenThrow(new BadJwtException("firma inválida"));
        ingresarConGoogle()
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("No se pudo verificar la cuenta de Google. Intenta de nuevo."));
    }

    @Test
    void avisaCuandoGoogleNoEstaConfigurado() throws Exception {
        when(google.configurado()).thenReturn(false);
        ingresarConGoogle()
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.detail").value("El inicio de sesión con Google no está disponible."));
    }
}
