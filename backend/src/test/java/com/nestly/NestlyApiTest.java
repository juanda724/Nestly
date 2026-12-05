package com.nestly;

import static org.assertj.core.api.Assertions.assertThat;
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

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import com.nestly.publicacion.PublicacionRepository;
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
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@ActiveProfiles("test")
class NestlyApiTest {

    /** PNG real y pequeño (40 x 30 px), generado al cargar la prueba. */
    private static final byte[] PNG = pngDePrueba();

    private static byte[] pngDePrueba() {
        try {
            var imagen = new java.awt.image.BufferedImage(40, 30, java.awt.image.BufferedImage.TYPE_INT_RGB);
            var salida = new java.io.ByteArrayOutputStream();
            javax.imageio.ImageIO.write(imagen, "png", salida);
            return salida.toByteArray();
        } catch (java.io.IOException e) {
            throw new java.io.UncheckedIOException(e);
        }
    }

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
    void elCorreoDeContactoEsOpcionalYSeValida() throws Exception {
        String token = registrar(correoAleatorio());
        String base = publicacionJson("VENTA", 4.5339, -75.6811, "null");
        String conCorreo = base.replace("\"barrio\"", "\"contactoEmail\": \"  Ana.Gomez@Correo.com \", \"barrio\"");
        String correoInvalido = base.replace("\"barrio\"", "\"contactoEmail\": \"no-es-un-correo\", \"barrio\"");
        String correoVacio = base.replace("\"barrio\"", "\"contactoEmail\": \"\", \"barrio\"");

        mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(conCorreo))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.contactoEmail").value("ana.gomez@correo.com"));

        mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(correoInvalido))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.contactoEmail").value("El correo no es válido"));

        mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(correoVacio))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.contactoEmail").doesNotExist());

        // Sin el campo también funciona (clientes anteriores)
        mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(base))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.contactoEmail").doesNotExist());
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
        String admin = tokenAdmin();

        mvc.perform(delete("/api/publicaciones/" + id).header(HttpHeaders.AUTHORIZATION, "Bearer " + admin))
                .andExpect(status().isNoContent());
    }

    // ---------- Habitaciones ----------

    @Test
    void unaHabitacionSeGuardaConSusDatosYSeFiltraAparte() throws Exception {
        String token = registrar(correoAleatorio());
        String json = mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(habitacionJson("ARRIENDO")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.categoria").value("HABITACION"))
                .andExpect(jsonPath("$.tipoInmueble").value("HABITACION"))
                .andExpect(jsonPath("$.banoPrivado").value(true))
                .andExpect(jsonPath("$.amoblada").value(false))
                .andExpect(jsonPath("$.internetIncluido").value(true))
                .andExpect(jsonPath("$.alimentacionIncluida").value(true))
                .andExpect(jsonPath("$.habitacionesDisponibles").value(2))
                .andExpect(jsonPath("$.quienVive").value("ESTUDIANTES"))
                // El número de habitaciones y baños del inmueble completo no aplica
                .andExpect(jsonPath("$.habitaciones").doesNotExist())
                .andExpect(jsonPath("$.banos").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        Integer habitacion = JsonPath.read(json, "$.id");
        Integer apartamento = crearPublicacion(token);

        mvc.perform(get("/api/publicaciones").param("categoria", "HABITACION"))
                .andExpect(jsonPath("$[*].id", hasItem(habitacion)))
                .andExpect(jsonPath("$[*].id", not(hasItem(apartamento))))
                .andExpect(jsonPath("$[?(@.id == " + habitacion + ")].habitacionesDisponibles").value(hasItem(2)))
                .andExpect(jsonPath("$[?(@.id == " + habitacion + ")].banoPrivado").value(hasItem(true)));
        // "Arriendo" son las casas y apartamentos: las habitaciones van aparte, también con el filtro anterior
        mvc.perform(get("/api/publicaciones").param("categoria", "ARRIENDO"))
                .andExpect(jsonPath("$[*].id", hasItem(apartamento)))
                .andExpect(jsonPath("$[*].id", not(hasItem(habitacion))));
        mvc.perform(get("/api/publicaciones").param("tipo", "ARRIENDO"))
                .andExpect(jsonPath("$[*].id", not(hasItem(habitacion))));
        mvc.perform(get("/api/publicaciones").param("categoria", "VENTA"))
                .andExpect(jsonPath("$[*].id", not(hasItem(habitacion))));
        // Sin filtro aparecen todas, cada una con su categoría
        mvc.perform(get("/api/publicaciones"))
                .andExpect(jsonPath("$[?(@.id == " + habitacion + ")].categoria").value(hasItem("HABITACION")))
                .andExpect(jsonPath("$[?(@.id == " + apartamento + ")].categoria").value(hasItem("ARRIENDO")));
    }

    @Test
    void unaHabitacionExigeSusDatosYSoloSeArrienda() throws Exception {
        String token = registrar(correoAleatorio());
        String sinDatos = """
                {"tipoOperacion": "ARRIENDO", "tipoInmueble": "HABITACION", "precio": 500000,
                 "contactoNombre": "Ana Gómez", "contactoTelefono": "3001234567", "barrio": "Centro",
                 "direccion": "Calle 18 # 16-22", "serviciosIncluidos": true,
                 "latitud": 4.5339, "longitud": -75.6811}""";
        mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(sinDatos))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.banoPrivado").value("Indica si el baño es privado o compartido"))
                .andExpect(jsonPath("$.errores.amoblada").exists())
                .andExpect(jsonPath("$.errores.internetIncluido").exists())
                .andExpect(jsonPath("$.errores.alimentacionIncluida").exists())
                .andExpect(jsonPath("$.errores.habitacionesDisponibles").exists())
                .andExpect(jsonPath("$.errores.quienVive").exists())
                // A una habitación no se le piden habitaciones ni baños del inmueble
                .andExpect(jsonPath("$.errores.habitaciones").doesNotExist())
                .andExpect(jsonPath("$.errores.banos").doesNotExist());

        mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(habitacionJson("VENTA")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.tipoOperacion").value("Las habitaciones solo se publican en arriendo"));

        mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(habitacionJson("ARRIENDO").replace("\"habitacionesDisponibles\": 2", "\"habitacionesDisponibles\": 0")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.habitacionesDisponibles").value("Debe haber al menos una habitación disponible"));

        // Una casa o un apartamento siguen exigiendo habitaciones y baños
        String sinHabitaciones = publicacionJson("VENTA", 4.5339, -75.6811, "null")
                .replace("\"habitaciones\": 3,", "").replace("\"banos\": 2,", "");
        mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(sinHabitaciones))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.habitaciones").value("El número de habitaciones es obligatorio"))
                .andExpect(jsonPath("$.errores.banos").value("El número de baños es obligatorio"));
    }

    @Test
    void alCambiarElTipoSeDescartanLosDatosQueNoAplican() throws Exception {
        String token = registrar(correoAleatorio());
        Integer id = JsonPath.read(mvc.perform(post("/api/publicaciones")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(habitacionJson("ARRIENDO")))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id");

        // Pasa a ser un apartamento: los datos de la habitación se borran aunque el cliente los envíe
        String apartamento = habitacionJson("ARRIENDO").replace("\"HABITACION\"", "\"APARTAMENTO\"")
                .replace("\"latitud\"", "\"habitaciones\": 3, \"banos\": 2, \"latitud\"");
        mvc.perform(put("/api/publicaciones/" + id).header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(apartamento))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categoria").value("ARRIENDO"))
                .andExpect(jsonPath("$.habitaciones").value(3))
                .andExpect(jsonPath("$.banoPrivado").doesNotExist())
                .andExpect(jsonPath("$.habitacionesDisponibles").doesNotExist())
                .andExpect(jsonPath("$.quienVive").doesNotExist());

        // Y de vuelta a habitación: se descartan las habitaciones y los baños del inmueble
        mvc.perform(put("/api/publicaciones/" + id).header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(habitacionJson("ARRIENDO").replace("\"latitud\"", "\"habitaciones\": 3, \"banos\": 2, \"latitud\"")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categoria").value("HABITACION"))
                .andExpect(jsonPath("$.habitaciones").doesNotExist())
                .andExpect(jsonPath("$.banos").doesNotExist());
    }

    // ---------- Locales, oficinas y lotes ----------

    @Test
    void localOficinaYLoteSeGuardanConSusDatos() throws Exception {
        String token = registrar(correoAleatorio());
        mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(localJson("ARRIENDO")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.categoria").value("ARRIENDO"))
                .andExpect(jsonPath("$.tipoInmueble").value("LOCAL"))
                .andExpect(jsonPath("$.parqueaderos").value(1))
                .andExpect(jsonPath("$.banos").value(1))
                .andExpect(jsonPath("$.metrosCuadrados").value(40))
                // Las divisiones son de oficina y las habitaciones de vivienda: se descartan
                .andExpect(jsonPath("$.divisiones").doesNotExist())
                .andExpect(jsonPath("$.habitaciones").doesNotExist());

        mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(oficinaJson("VENTA")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.categoria").value("VENTA"))
                .andExpect(jsonPath("$.divisiones").value(4))
                .andExpect(jsonPath("$.parqueaderos").value(2))
                // "Amoblada" solo aplica a las habitaciones: en una oficina se descarta
                .andExpect(jsonPath("$.amoblada").doesNotExist());

        mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(loteJson("VENTA")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.categoria").value("VENTA"))
                .andExpect(jsonPath("$.metrosCuadrados").value(170))
                .andExpect(jsonPath("$.frenteMetros").value(8.5))
                .andExpect(jsonPath("$.fondoMetros").value(20.0))
                // Un lote no tiene piso ni baños
                .andExpect(jsonPath("$.piso").doesNotExist())
                .andExpect(jsonPath("$.banos").doesNotExist());
    }

    @Test
    void elMapaSeFiltraPorGrupoDeInmueble() throws Exception {
        String token = registrar(correoAleatorio());
        Integer local = crear(token, localJson("ARRIENDO"));
        Integer oficina = crear(token, oficinaJson("VENTA"));
        Integer lote = crear(token, loteJson("VENTA"));
        Integer apartamento = crearPublicacion(token);
        Integer habitacion = crear(token, habitacionJson("ARRIENDO"));

        mvc.perform(get("/api/publicaciones").param("grupo", "LOCAL"))
                .andExpect(jsonPath("$[*].id", hasItem(local)))
                .andExpect(jsonPath("$[*].id", not(hasItem(oficina))))
                .andExpect(jsonPath("$[*].id", not(hasItem(lote))))
                .andExpect(jsonPath("$[*].id", not(hasItem(apartamento))));
        mvc.perform(get("/api/publicaciones").param("grupo", "OFICINA"))
                .andExpect(jsonPath("$[*].id", hasItem(oficina)))
                .andExpect(jsonPath("$[*].id", not(hasItem(local))))
                .andExpect(jsonPath("$[*].id", not(hasItem(apartamento))));
        // Vivienda incluye las habitaciones
        mvc.perform(get("/api/publicaciones").param("grupo", "VIVIENDA"))
                .andExpect(jsonPath("$[*].id", hasItem(apartamento)))
                .andExpect(jsonPath("$[*].id", hasItem(habitacion)))
                .andExpect(jsonPath("$[*].id", not(hasItem(local))));
        mvc.perform(get("/api/publicaciones").param("grupo", "LOTE"))
                .andExpect(jsonPath("$[*].id", hasItem(lote)))
                .andExpect(jsonPath("$[*].id", not(hasItem(oficina))));
        // Los dos filtros se combinan
        mvc.perform(get("/api/publicaciones").param("categoria", "VENTA").param("grupo", "OFICINA"))
                .andExpect(jsonPath("$[*].id", hasItem(oficina)))
                .andExpect(jsonPath("$[*].id", not(hasItem(lote))));
        mvc.perform(get("/api/publicaciones").param("categoria", "VENTA").param("grupo", "LOCAL"))
                .andExpect(jsonPath("$[*].id", not(hasItem(local))));
        // Un valor que ya no existe se rechaza
        mvc.perform(get("/api/publicaciones").param("grupo", "COMERCIAL"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void cadaTipoNuevoExigeSusDatos() throws Exception {
        String token = registrar(correoAleatorio());
        String base = """
                {"tipoOperacion": "VENTA", "tipoInmueble": "%s", "precio": 90000000,
                 "contactoNombre": "Ana Gómez", "contactoTelefono": "3001234567", "barrio": "Centro",
                 "direccion": "Calle 18 # 16-22", "latitud": 4.5339, "longitud": -75.6811}""";

        mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(base.formatted("LOCAL")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.metrosCuadrados").value("Indica el área en m²"))
                .andExpect(jsonPath("$.errores.banos").value("El número de baños es obligatorio"))
                .andExpect(jsonPath("$.errores.habitaciones").doesNotExist());

        mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(base.formatted("OFICINA")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.metrosCuadrados").exists())
                .andExpect(jsonPath("$.errores.banos").exists())
                .andExpect(jsonPath("$.errores.amoblada").doesNotExist());

        mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(base.formatted("LOTE")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.metrosCuadrados").exists())
                .andExpect(jsonPath("$.errores.banos").doesNotExist());

        // Un lote en arriendo no pide "servicios incluidos": no hay servicios que incluir
        mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(loteJson("ARRIENDO")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.serviciosIncluidos").doesNotExist());

        mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loteJson("VENTA").replace("\"frenteMetros\": 8.5", "\"frenteMetros\": 0")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.frenteMetros").value("El frente debe ser mayor que cero"));
    }

    @Test
    void alPasarAUnLoteSeDescartanLosDatosDeVivienda() throws Exception {
        String token = registrar(correoAleatorio());
        Integer id = crearPublicacion(token);
        String lote = loteJson("ARRIENDO")
                .replace("\"latitud\"", "\"habitaciones\": 3, \"banos\": 2, \"piso\": 3, \"latitud\"");
        mvc.perform(put("/api/publicaciones/" + id).header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(lote))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tipoInmueble").value("LOTE"))
                .andExpect(jsonPath("$.metrosCuadrados").value(170))
                .andExpect(jsonPath("$.habitaciones").doesNotExist())
                .andExpect(jsonPath("$.banos").doesNotExist())
                .andExpect(jsonPath("$.piso").doesNotExist())
                .andExpect(jsonPath("$.serviciosIncluidos").doesNotExist());
    }

    // ---------- Vencimiento ----------

    @Autowired
    PublicacionRepository repositorio;

    @Autowired
    TransactionTemplate transaccion;

    /** Simula el paso del tiempo cambiando directamente la fecha de vencimiento. */
    private void venceEn(Integer id, Instant fecha) {
        transaccion.executeWithoutResult(s -> repositorio.findById(id.longValue()).orElseThrow().vigenteHasta(fecha));
    }

    private static Instant leerFecha(String json, String ruta) {
        return Instant.parse(JsonPath.read(json, ruta));
    }

    @Test
    void unaPublicacionNuevaQuedaVigente60Dias() throws Exception {
        String token = registrar(correoAleatorio());
        String json = mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(publicacionJson("ARRIENDO", 4.5339, -75.6811, "true")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.vencida").value(false))
                .andExpect(jsonPath("$.porVencer").value(false))
                .andReturn().getResponse().getContentAsString();

        Duration restante = Duration.between(Instant.now(), leerFecha(json, "$.venceEn"));
        assertThat(restante).isBetween(Duration.ofDays(60).minusMinutes(1), Duration.ofDays(60));
    }

    @Test
    void unaPublicacionVencidaSeOcultaPeroElDuenoLaVe() throws Exception {
        String dueno = registrar(correoAleatorio());
        String otro = registrar(correoAleatorio());
        String admin = tokenAdmin();
        Integer id = crearPublicacion(dueno);
        venceEn(id, Instant.now().minus(1, ChronoUnit.HOURS));

        mvc.perform(get("/api/publicaciones"))
                .andExpect(jsonPath("$[*].id", not(hasItem(id))));
        mvc.perform(get("/api/publicaciones/" + id))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("La publicación no existe o ya venció"));
        mvc.perform(get("/api/publicaciones/" + id).header(HttpHeaders.AUTHORIZATION, "Bearer " + otro))
                .andExpect(status().isNotFound());

        mvc.perform(get("/api/publicaciones/" + id).header(HttpHeaders.AUTHORIZATION, "Bearer " + dueno))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.vencida").value(true));
        mvc.perform(get("/api/publicaciones/" + id).header(HttpHeaders.AUTHORIZATION, "Bearer " + admin))
                .andExpect(status().isOk());
        mvc.perform(get("/api/publicaciones/mias").header(HttpHeaders.AUTHORIZATION, "Bearer " + dueno))
                .andExpect(jsonPath("$[?(@.id == " + id + ")].vencida").value(hasItem(true)));
    }

    @Test
    void seMarcaPorVencerLaUltimaSemana() throws Exception {
        String dueno = registrar(correoAleatorio());
        Integer id = crearPublicacion(dueno);
        venceEn(id, Instant.now().plus(3, ChronoUnit.DAYS));

        mvc.perform(get("/api/publicaciones/mias").header(HttpHeaders.AUTHORIZATION, "Bearer " + dueno))
                .andExpect(jsonPath("$[?(@.id == " + id + ")].porVencer").value(hasItem(true)))
                .andExpect(jsonPath("$[?(@.id == " + id + ")].vencida").value(hasItem(false)));
        // Todavía aparece en el mapa
        mvc.perform(get("/api/publicaciones")).andExpect(jsonPath("$[*].id", hasItem(id)));
    }

    @Test
    void renovarLaVuelveAMostrarYNoAcumulaDias() throws Exception {
        String dueno = registrar(correoAleatorio());
        String otro = registrar(correoAleatorio());
        Integer id = crearPublicacion(dueno);
        venceEn(id, Instant.now().minus(5, ChronoUnit.DAYS));

        mvc.perform(post("/api/publicaciones/" + id + "/renovar")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/publicaciones/" + id + "/renovar").header(HttpHeaders.AUTHORIZATION, "Bearer " + otro))
                .andExpect(status().isForbidden());

        String primera = mvc.perform(post("/api/publicaciones/" + id + "/renovar")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + dueno))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.vencida").value(false))
                .andReturn().getResponse().getContentAsString();
        mvc.perform(get("/api/publicaciones")).andExpect(jsonPath("$[*].id", hasItem(id)));

        String segunda = mvc.perform(post("/api/publicaciones/" + id + "/renovar")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + dueno))
                .andReturn().getResponse().getContentAsString();
        Duration diferencia = Duration.between(leerFecha(primera, "$.venceEn"), leerFecha(segunda, "$.venceEn"));
        assertThat(diferencia).isLessThan(Duration.ofMinutes(1));
    }

    @Test
    void laFechaDePublicacionNoCambiaAlEditarNiAlRenovar() throws Exception {
        String dueno = registrar(correoAleatorio());
        Integer id = crearPublicacion(dueno);
        String creada = mvc.perform(get("/api/publicaciones/" + id))
                .andReturn().getResponse().getContentAsString();
        Instant publicada = leerFecha(creada, "$.creadoEn");
        assertThat(Duration.between(publicada, Instant.now())).isLessThan(Duration.ofMinutes(1));

        // El resumen del mapa trae la misma fecha
        String mapa = mvc.perform(get("/api/publicaciones")).andReturn().getResponse().getContentAsString();
        List<String> enMapa = JsonPath.read(mapa, "$[?(@.id == " + id + ")].creadoEn");
        assertThat(Instant.parse(enMapa.getFirst())).isEqualTo(publicada);

        mvc.perform(put("/api/publicaciones/" + id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + dueno)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(publicacionJson("VENTA", 4.5339, -75.6811, null)))
                .andExpect(status().isOk());
        venceEn(id, Instant.now().minus(1, ChronoUnit.DAYS));
        String renovada = mvc.perform(post("/api/publicaciones/" + id + "/renovar")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + dueno))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(leerFecha(renovada, "$.creadoEn")).isEqualTo(publicada);
    }

    // ---------- Geocodificación ----------

    @Test
    void laDireccionDelPinRequiereSesionYUbicacionEnArmenia() throws Exception {
        mvc.perform(get("/api/geocodificacion/inversa").param("latitud", "4.54").param("longitud", "-75.67"))
                .andExpect(status().isUnauthorized());

        String token = registrar(correoAleatorio());
        // Bogotá: se rechaza antes de consultar OpenStreetMap
        mvc.perform(get("/api/geocodificacion/inversa")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .param("latitud", "4.7110").param("longitud", "-74.0721"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("La ubicación debe estar dentro de Armenia, Quindío"));
    }

    // ---------- Fotos ----------

    @Test
    void fotosValidasMaximoOchoYSoloImagenes() throws Exception {
        String token = registrar(correoAleatorio());
        Integer id = crearPublicacion(token);

        // Un archivo de texto disfrazado de .jpg se rechaza
        mvc.perform(subirFotos(id, token, new MockMultipartFile("fotos", "falsa.jpg", "image/jpeg",
                        "no soy una imagen".getBytes())))
                .andExpect(status().isBadRequest());

        // Subir 8 fotos
        MockMultipartFile[] ocho = new MockMultipartFile[8];
        for (int i = 0; i < 8; i++) {
            ocho[i] = new MockMultipartFile("fotos", "foto" + i + ".png", "image/png", PNG);
        }
        String respuesta = mvc.perform(subirFotos(id, token, ocho))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$", hasSize(8)))
                .andExpect(jsonPath("$[0].url", startsWith("/api/fotos/")))
                .andReturn().getResponse().getContentAsString();

        // La novena no cabe
        mvc.perform(subirFotos(id, token, new MockMultipartFile("fotos", "extra.png", "image/png", PNG)))
                .andExpect(status().isBadRequest());

        // La foto se puede ver sin sesión, se guardó como JPG y es la portada en el mapa
        String url = JsonPath.read(respuesta, "$[0].url");
        org.assertj.core.api.Assertions.assertThat(url).endsWith(".jpg");
        mvc.perform(get(url))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, "image/jpeg"));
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

    /** La cuenta admin@nestly.test puede existir ya por otra prueba del mismo contexto. */
    private String tokenAdmin() throws Exception {
        var login = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "admin@nestly.test", "password": "clave-segura-123"}"""))
                .andReturn().getResponse();
        return login.getStatus() == 200 ? JsonPath.read(login.getContentAsString(), "$.token") : registrar("admin@nestly.test");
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

    private static String habitacionJson(String tipo) {
        return """
                {
                  "tipoOperacion": "%s",
                  "tipoInmueble": "HABITACION",
                  "precio": 550000,
                  "contactoNombre": "Ana Gómez",
                  "contactoTelefono": "3001234567",
                  "barrio": "La Castellana",
                  "direccion": "Carrera 15 # 12N-40",
                  "serviciosIncluidos": true,
                  "banoPrivado": true,
                  "amoblada": false,
                  "internetIncluido": true,
                  "alimentacionIncluida": true,
                  "habitacionesDisponibles": 2,
                  "quienVive": "ESTUDIANTES",
                  "latitud": 4.5339,
                  "longitud": -75.6811
                }
                """.formatted(tipo);
    }

    private Integer crear(String token, String json) throws Exception {
        String respuesta = mvc.perform(post("/api/publicaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(respuesta, "$.id");
    }

    /** Local en centro comercial; incluye divisiones, que no aplican y deben descartarse. */
    private static String localJson(String tipo) {
        return """
                {
                  "tipoOperacion": "%s",
                  "tipoInmueble": "LOCAL",
                  "precio": 2500000,
                  "contactoNombre": "Ana Gómez",
                  "contactoTelefono": "3001234567",
                  "barrio": "Centro",
                  "direccion": "Carrera 14 # 18-35",
                  "piso": 1,
                  "banos": 1,
                  "metrosCuadrados": 40,
                  "serviciosIncluidos": false,
                  "parqueaderos": 1,
                  "divisiones": 2,
                  "latitud": 4.5352,
                  "longitud": -75.6762
                }
                """.formatted(tipo);
    }

    private static String oficinaJson(String tipo) {
        return """
                {
                  "tipoOperacion": "%s",
                  "tipoInmueble": "OFICINA",
                  "precio": 320000000,
                  "contactoNombre": "Ana Gómez",
                  "contactoTelefono": "3001234567",
                  "barrio": "La Castellana",
                  "direccion": "Avenida Bolívar # 14N-50",
                  "piso": 6,
                  "banos": 2,
                  "metrosCuadrados": 80,
                  "serviciosIncluidos": false,
                  "amoblada": true,
                  "parqueaderos": 2,
                  "divisiones": 4,
                  "latitud": 4.5505,
                  "longitud": -75.6640
                }
                """.formatted(tipo);
    }

    /** Lote sin "servicios incluidos", que no aplica a los lotes ni en arriendo. */
    private static String loteJson(String tipo) {
        return """
                {
                  "tipoOperacion": "%s",
                  "tipoInmueble": "LOTE",
                  "precio": 180000000,
                  "contactoNombre": "Ana Gómez",
                  "contactoTelefono": "3001234567",
                  "barrio": "Puerto Espejo",
                  "direccion": "Calle 60 # 25-10",
                  "metrosCuadrados": 170,
                  "frenteMetros": 8.5,
                  "fondoMetros": 20,
                  "latitud": 4.5050,
                  "longitud": -75.7000
                }
                """.formatted(tipo);
    }

    private static String correoAleatorio() {
        return "prueba-" + UUID.randomUUID() + "@nestly.test";
    }
}
