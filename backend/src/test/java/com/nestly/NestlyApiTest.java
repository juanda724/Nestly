package com.nestly;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@ActiveProfiles("test")
class NestlyApiTest {

    /** Cabecera mínima de un PNG: suficiente para que se reconozca como imagen. */
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};

    @Autowired
    WebApplicationContext contexto;

    MockMvc mvc;

    @BeforeEach
    void preparar() {
        mvc = MockMvcBuilders.webAppContextSetup(contexto).apply(springSecurity()).build();
    }

    // ---------- Autenticación ----------

    @Test
    void registroLoginYPerfil() throws Exception {
        String email = correoAleatorio();
        registrar(email);

        String token = JsonPath.read(mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "%s", "password": "clave-segura-123"}""".formatted(email.toUpperCase())))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(), "$.token");

        mvc.perform(get("/api/usuarios/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.rol").value("USUARIO"));
    }

    @Test
    void correoRepetidoYClaveIncorrecta() throws Exception {
        String email = correoAleatorio();
        registrar(email);

        mvc.perform(post("/api/auth/registro").contentType(MediaType.APPLICATION_JSON)
                        .content(registroJson(email)))
                .andExpect(status().isConflict());

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "%s", "password": "otra-clave-999"}""".formatted(email)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Correo o contraseña incorrectos"));
    }

    @Test
    void registroConDatosInvalidosMuestraErroresPorCampo() throws Exception {
        mvc.perform(post("/api/auth/registro").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre": "", "email": "no-es-correo", "password": "123", "telefono": "12345"}"""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.nombre").exists())
                .andExpect(jsonPath("$.errores.email").exists())
                .andExpect(jsonPath("$.errores.password").exists())
                .andExpect(jsonPath("$.errores.telefono").exists());
    }

    // ---------- Publicaciones ----------

    @Test
    void publicarSinSesionNoEstaPermitido() throws Exception {
        mvc.perform(post("/api/publicaciones").contentType(MediaType.APPLICATION_JSON)
                        .content(publicacionJson("ARRIENDO", 4.5339, -75.6811, "true")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void cicloCompletoDeUnaPublicacion() throws Exception {
        String token = registrar(correoAleatorio());

        Integer id = JsonPath.read(mvc.perform(post("/api/publicaciones")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(publicacionJson("ARRIENDO", 4.5339, -75.6811, "true")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.contactoTelefono").value("3001234567"))
                .andExpect(jsonPath("$.serviciosIncluidos").value(true))
                .andReturn().getResponse().getContentAsString(), "$.id");

        // Cualquiera la ve en el mapa, sin sesión
        mvc.perform(get("/api/publicaciones").param("tipo", "ARRIENDO"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", hasItem(id)));
        mvc.perform(get("/api/publicaciones").param("tipo", "VENTA"))
                .andExpect(jsonPath("$[*].id", not(hasItem(id))));
        mvc.perform(get("/api/publicaciones/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.barrio").value("La Castellana"));

        // Aparece en "mis publicaciones"
        mvc.perform(get("/api/publicaciones/mias").header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(jsonPath("$[*].id", hasItem(id)));

        // Al pasarla a venta, "servicios incluidos" se descarta
        mvc.perform(put("/api/publicaciones/" + id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(publicacionJson("VENTA", 4.5339, -75.6811, "true")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tipoOperacion").value("VENTA"))
                .andExpect(jsonPath("$.serviciosIncluidos").doesNotExist());

        // Otra persona no puede borrarla
        String otro = registrar(correoAleatorio());
        mvc.perform(delete("/api/publicaciones/" + id).header(HttpHeaders.AUTHORIZATION, "Bearer " + otro))
                .andExpect(status().isForbidden());

        // El dueño la retira y desaparece
        mvc.perform(delete("/api/publicaciones/" + id).header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/publicaciones/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void ubicacionFueraDeArmeniaSeRechaza() throws Exception {
        String token = registrar(correoAleatorio());
        // Coordenadas de Bogotá
        mvc.perform(post("/api/publicaciones")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(publicacionJson("VENTA", 4.7110, -74.0721, "null")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("La ubicación debe estar dentro de Armenia, Quindío"));
    }

    @Test
    void arriendoExigeIndicarServicios() throws Exception {
        String token = registrar(correoAleatorio());
        mvc.perform(post("/api/publicaciones")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(publicacionJson("ARRIENDO", 4.5339, -75.6811, "null")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.serviciosIncluidosValido").exists());
    }

    @Test
    void adminPuedeRetirarPublicacionesAjenas() throws Exception {
        String dueno = registrar(correoAleatorio());
        Integer id = crearPublicacion(dueno);
        String admin = registrar("admin@nestly.test");

        mvc.perform(delete("/api/publicaciones/" + id).header(HttpHeaders.AUTHORIZATION, "Bearer " + admin))
                .andExpect(status().isNoContent());
    }

    // ---------- Fotos ----------

    @Test
    void fotosValidasMaximoSeisYSoloImagenes() throws Exception {
        String token = registrar(correoAleatorio());
        Integer id = crearPublicacion(token);

        // Un archivo de texto disfrazado de .jpg se rechaza
        mvc.perform(subirFotos(id, token, new MockMultipartFile("fotos", "falsa.jpg", "image/jpeg",
                        "no soy una imagen".getBytes())))
                .andExpect(status().isBadRequest());

        // Subir 6 fotos
        MockMultipartFile[] seis = new MockMultipartFile[6];
        for (int i = 0; i < 6; i++) {
            seis[i] = new MockMultipartFile("fotos", "foto" + i + ".png", "image/png", PNG);
        }
        String respuesta = mvc.perform(subirFotos(id, token, seis))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$", hasSize(6)))
                .andExpect(jsonPath("$[0].url", startsWith("/api/fotos/")))
                .andReturn().getResponse().getContentAsString();

        // La séptima no cabe
        mvc.perform(subirFotos(id, token, new MockMultipartFile("fotos", "extra.png", "image/png", PNG)))
                .andExpect(status().isBadRequest());

        // La foto se puede ver sin sesión y es la portada en el mapa
        String url = JsonPath.read(respuesta, "$[0].url");
        mvc.perform(get(url))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, "image/png"));
        mvc.perform(get("/api/publicaciones").param("tipo", "ARRIENDO"))
                .andExpect(jsonPath("$[?(@.id == " + id + ")].fotoPortada").value(hasItem(url)));

        // Borrar una foto
        Integer fotoId = JsonPath.read(respuesta, "$[0].id");
        mvc.perform(delete("/api/publicaciones/" + id + "/fotos/" + fotoId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isNoContent());
        mvc.perform(get(url)).andExpect(status().isNotFound());

        // Rutas raras no salen de la carpeta de fotos
        mvc.perform(get("/api/fotos/..%2Fapplication.yml")).andExpect(status().is4xxClientError());
    }

    // ---------- Ayudas ----------

    private MockMultipartHttpServletRequestBuilder subirFotos(Integer id, String token, MockMultipartFile... archivos) {
        MockMultipartHttpServletRequestBuilder req = multipart("/api/publicaciones/" + id + "/fotos");
        for (MockMultipartFile archivo : archivos) {
            req.file(archivo);
        }
        req.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
        return req;
    }

    private Integer crearPublicacion(String token) throws Exception {
        return JsonPath.read(mvc.perform(post("/api/publicaciones")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(publicacionJson("ARRIENDO", 4.5339, -75.6811, "false")))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id");
    }

    private String registrar(String email) throws Exception {
        String respuesta = mvc.perform(post("/api/auth/registro")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registroJson(email)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(respuesta, "$.token");
    }

    private static String registroJson(String email) {
        return """
                {"nombre": "Ana Gómez", "email": "%s", "password": "clave-segura-123", "telefono": "3001234567"}
                """.formatted(email);
    }

    private static String publicacionJson(String tipo, double lat, double lng, String servicios) {
        return """
                {
                  "tipoOperacion": "%s",
                  "tipoInmueble": "APARTAMENTO",
                  "precio": 1200000,
                  "contactoNombre": "Ana Gómez",
                  "contactoTelefono": "3001234567",
                  "barrio": "La Castellana",
                  "direccion": "Calle 10 # 5-20",
                  "nombreConjunto": "Conjunto Los Robles",
                  "piso": 3,
                  "habitaciones": 3,
                  "banos": 2,
                  "metrosCuadrados": 75,
                  "serviciosIncluidos": %s,
                  "descripcion": "Apartamento iluminado cerca al parque",
                  "latitud": %s,
                  "longitud": %s
                }
                """.formatted(tipo, servicios, lat, lng);
    }

    private static String correoAleatorio() {
        return "prueba-" + UUID.randomUUID() + "@nestly.test";
    }
}
