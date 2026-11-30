package com.nestly.publicacion.aviso;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import com.nestly.correo.EnviadorCorreos;
import com.nestly.correo.EnviadorCorreos.Correo;
import com.nestly.correo.EnviadorCorreos.CorreoNoEnviadoException;
import com.nestly.publicacion.PublicacionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.context.WebApplicationContext;

/** El envío real se reemplaza por un simulador para comprobar qué correos salen. */
@SpringBootTest
@ActiveProfiles("test")
class AvisosVencimientoTest {

    @Autowired
    WebApplicationContext contexto;

    @Autowired
    AvisosVencimiento avisos;

    @Autowired
    AvisosVencimiento.Programador programador;

    @Autowired
    PublicacionRepository repositorio;

    @Autowired
    TransactionTemplate transaccion;

    @MockitoBean
    EnviadorCorreos enviador;

    MockMvc mvc;

    @BeforeEach
    void preparar() {
        mvc = MockMvcBuilders.webAppContextSetup(contexto).apply(springSecurity()).build();
        // Deja todo lo existente fuera de la ventana de aviso, para que cada prueba controle sus datos
        transaccion.executeWithoutResult(s -> repositorio.findAll()
                .forEach(p -> p.vigenteHasta(Instant.now().plus(60, ChronoUnit.DAYS))));
        clearInvocations(enviador);
    }

    // ---------- Casos ----------

    @Test
    void avisaUnaSolaVezLasQueVencenEnLaUltimaSemana() throws Exception {
        String email = correo();
        String token = registrar(email, "Laura Restrepo");
        int porVencer = crear(token, "Centro");
        int lejana = crear(token, "Granada");
        venceEn(porVencer, Instant.now().plus(3, ChronoUnit.DAYS));

        var resultado = avisos.enviarPendientes();

        assertThat(resultado.correosEnviados()).isEqualTo(1);
        assertThat(resultado.publicacionesAvisadas()).isEqualTo(1);
        Correo correo = unicoCorreo();
        assertThat(correo.para()).isEqualTo(email);
        assertThat(correo.asunto()).startsWith("Tu publicación en Nestly vence el");
        assertThat(correo.texto()).contains("Hola Laura,", "Apartamento en arriendo, Centro", "/mis-publicaciones");
        assertThat(correo.texto()).doesNotContain("Granada"); // la otra vence en 60 días

        // Una segunda revisión no repite el aviso
        clearInvocations(enviador);
        assertThat(avisos.enviarPendientes().correosEnviados()).isZero();
        verify(enviador, never()).enviar(any());
        assertThat(lejana).isPositive();
    }

    /** La revisión diaria debe guardar las marcas igual que la manual (antes no lo hacía). */
    @Test
    void laRevisionProgramadaTampocoRepiteAvisos() throws Exception {
        String token = registrar(correo(), "Sofía");
        int id = crear(token, "Centro");
        venceEn(id, Instant.now().plus(2, ChronoUnit.DAYS));

        programador.revisionProgramada();
        verify(enviador, times(1)).enviar(any());

        clearInvocations(enviador);
        programador.revisionProgramada();
        verify(enviador, never()).enviar(any());
    }

    @Test
    void unSoloCorreoPorPersonaConTodasSusPublicaciones() throws Exception {
        String token = registrar(correo(), "Carlos Pérez");
        int a = crear(token, "La Patria");
        int b = crear(token, "El Bosque");
        venceEn(a, Instant.now().plus(2, ChronoUnit.DAYS));
        venceEn(b, Instant.now().plus(5, ChronoUnit.DAYS));

        var resultado = avisos.enviarPendientes();

        assertThat(resultado.correosEnviados()).isEqualTo(1);
        assertThat(resultado.publicacionesAvisadas()).isEqualTo(2);
        Correo correo = unicoCorreo();
        assertThat(correo.asunto()).isEqualTo("Tienes 2 publicaciones en Nestly por vencer");
        assertThat(correo.texto()).contains("La Patria", "El Bosque");
    }

    @Test
    void alRenovarSeVuelveAAvisarEnElSiguienteVencimiento() throws Exception {
        String token = registrar(correo(), "Ana Gómez");
        int id = crear(token, "Laureles");
        venceEn(id, Instant.now().plus(3, ChronoUnit.DAYS));
        avisos.enviarPendientes();

        // Renueva y, tiempo después, vuelve a estar por vencer
        mvc.perform(post("/api/publicaciones/" + id + "/renovar").header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk());
        venceEn(id, Instant.now().plus(4, ChronoUnit.DAYS));
        clearInvocations(enviador);

        assertThat(avisos.enviarPendientes().correosEnviados()).isEqualTo(1);
    }

    @Test
    void noAvisaLasYaVencidas() throws Exception {
        String token = registrar(correo(), "Pedro");
        int id = crear(token, "Centro");
        venceEn(id, Instant.now().minus(1, ChronoUnit.DAYS));

        assertThat(avisos.enviarPendientes().correosEnviados()).isZero();
        verify(enviador, never()).enviar(any());
    }

    @Test
    void siElCorreoFallaSeReintentaEnLaSiguienteRevision() throws Exception {
        String email = correo();
        String token = registrar(email, "Marta");
        int id = crear(token, "Centro");
        venceEn(id, Instant.now().plus(1, ChronoUnit.DAYS));

        doThrow(new CorreoNoEnviadoException("servidor caído", null))
                .when(enviador).enviar(argThat(c -> c.para().equals(email)));
        var primera = avisos.enviarPendientes();
        assertThat(primera.correosFallidos()).isEqualTo(1);
        assertThat(primera.correosEnviados()).isZero();

        // El servidor se recupera
        org.mockito.Mockito.reset(enviador);
        assertThat(avisos.enviarPendientes().correosEnviados()).isEqualTo(1);
        verify(enviador, times(1)).enviar(argThat(c -> c.para().equals(email)));
    }

    @Test
    void losDatosDelUsuarioSeEscapanEnElHtml() throws Exception {
        String token = registrar(correo(), "<b>Hacker</b>");
        int id = crear(token, "<script>alert(1)</script>");
        venceEn(id, Instant.now().plus(2, ChronoUnit.DAYS));

        avisos.enviarPendientes();

        String html = unicoCorreo().html();
        assertThat(html).doesNotContain("<script>alert(1)</script>").doesNotContain("<b>Hacker</b>");
        assertThat(html).contains("&lt;script&gt;alert(1)&lt;/script&gt;");
    }

    @Test
    void soloUnAdministradorPuedeLanzarLaRevisionManual() throws Exception {
        String usuario = registrar(correo(), "Normal");
        mvc.perform(post("/api/admin/avisos-vencimiento")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/admin/avisos-vencimiento").header(HttpHeaders.AUTHORIZATION, "Bearer " + usuario))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/admin/avisos-vencimiento").header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenAdmin()))
                .andExpect(status().isOk());
    }

    // ---------- Ayudas ----------

    private Correo unicoCorreo() {
        ArgumentCaptor<Correo> captor = ArgumentCaptor.forClass(Correo.class);
        verify(enviador, times(1)).enviar(captor.capture());
        return captor.getValue();
    }

    private void venceEn(int id, Instant fecha) {
        transaccion.executeWithoutResult(s -> repositorio.findById((long) id).orElseThrow().vigenteHasta(fecha));
    }

    private static String correo() {
        return "aviso-" + UUID.randomUUID() + "@nestly.test";
    }

    private String registrar(String email, String nombre) throws Exception {
        String json = mvc.perform(post("/api/auth/registro").contentType(MediaType.APPLICATION_JSON).content("""
                        {"nombre": "%s", "email": "%s", "password": "clave-segura-123"}""".formatted(nombre, email)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.token");
    }

    private String tokenAdmin() throws Exception {
        var login = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\": \"admin@nestly.test\", \"password\": \"clave-segura-123\"}"))
                .andReturn().getResponse();
        return login.getStatus() == 200
                ? JsonPath.read(login.getContentAsString(), "$.token")
                : registrar("admin@nestly.test", "Admin");
    }

    private int crear(String token, String barrio) throws Exception {
        String json = mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"tipoOperacion": "ARRIENDO", "tipoInmueble": "APARTAMENTO", "precio": 900000,
                                 "contactoNombre": "Contacto", "contactoTelefono": "3001234567",
                                 "barrio": %s, "direccion": "Calle 21 # 15-30",
                                 "habitaciones": 2, "banos": 1, "serviciosIncluidos": false,
                                 "latitud": 4.5339, "longitud": -75.6811}""".formatted(jsonTexto(barrio))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    private static String jsonTexto(String texto) {
        return "\"" + texto.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
    }
}
