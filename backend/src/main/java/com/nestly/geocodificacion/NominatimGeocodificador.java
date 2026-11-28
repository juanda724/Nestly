package com.nestly.geocodificacion;

import java.util.List;
import java.util.Locale;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.nestly.comun.NestlyProperties;
import com.nestly.comun.error.NestlyException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Búsqueda de direcciones con Nominatim (OpenStreetMap). Es gratis, pero su política
 * de uso pide máximo 1 consulta por segundo e identificar la aplicación.
 * Las direcciones colombianas no siempre se encuentran exactas: por eso el usuario
 * ajusta el pin en el mapa antes de publicar.
 */
@Component
public class NominatimGeocodificador implements Geocodificador {

    private static final Logger log = LoggerFactory.getLogger(NominatimGeocodificador.class);
    private static final long PAUSA_MINIMA_MS = 1100;

    private final RestClient cliente;
    private final NestlyProperties props;
    private long ultimaConsulta;

    public NominatimGeocodificador(NestlyProperties props) {
        this.props = props;
        this.cliente = RestClient.builder()
                .baseUrl(props.geocodificacion().url())
                .defaultHeader(HttpHeaders.USER_AGENT, props.geocodificacion().userAgent())
                .defaultHeader(HttpHeaders.ACCEPT_LANGUAGE, "es")
                .build();
    }

    @Override
    public List<ResultadoGeocodificacion> buscar(String direccion) {
        // Nominatim no entiende el "#" de las direcciones colombianas (Calle 10 # 5-20)
        String consulta = direccion.replace('#', ' ').replaceAll("\\s+", " ").trim()
                + props.geocodificacion().sufijoBusqueda();
        var zona = props.zona();
        String viewbox = String.format(Locale.ROOT, "%f,%f,%f,%f",
                zona.lngMin(), zona.latMax(), zona.lngMax(), zona.latMin());
        esperarTurno();
        try {
            List<LugarNominatim> lugares = cliente.get()
                    .uri(u -> u.path("/search")
                            .queryParam("q", consulta)
                            .queryParam("format", "jsonv2")
                            .queryParam("countrycodes", "co")
                            .queryParam("viewbox", viewbox)
                            .queryParam("bounded", 1)
                            .queryParam("limit", 5)
                            .build())
                    .retrieve()
                    .body(new ParameterizedTypeReference<List<LugarNominatim>>() {
                    });
            if (lugares == null) {
                return List.of();
            }
            return lugares.stream()
                    .map(l -> new ResultadoGeocodificacion(
                            Double.parseDouble(l.lat()), Double.parseDouble(l.lon()), resumir(l.nombre())))
                    .filter(r -> zona.contiene(r.latitud(), r.longitud()))
                    .toList();
        } catch (RestClientException | NumberFormatException e) {
            log.warn("Falló la búsqueda de dirección en Nominatim", e);
            throw NestlyException.servicioNoDisponible(
                    "No se pudo buscar la dirección en este momento. Ubica el pin manualmente en el mapa.");
        }
    }

    @Override
    public DireccionSugerida buscarInversa(double latitud, double longitud) {
        if (!props.zona().contiene(latitud, longitud)) {
            throw NestlyException.invalido("La ubicación debe estar dentro de Armenia, Quindío");
        }
        esperarTurno();
        try {
            LugarInverso lugar = cliente.get()
                    .uri(u -> u.path("/reverse")
                            .queryParam("lat", String.format(Locale.ROOT, "%.7f", latitud))
                            .queryParam("lon", String.format(Locale.ROOT, "%.7f", longitud))
                            .queryParam("format", "jsonv2")
                            .queryParam("zoom", 18)
                            .queryParam("addressdetails", 1)
                            .build())
                    .retrieve()
                    .body(LugarInverso.class);
            return sugerir(lugar == null ? null : lugar.direccion());
        } catch (RestClientException e) {
            log.warn("Falló la búsqueda inversa en Nominatim", e);
            throw NestlyException.servicioNoDisponible(
                    "No se pudo obtener la dirección de ese punto. Escríbela manualmente.");
        }
    }

    /**
     * Arma la sugerencia con los datos de OpenStreetMap. Ejemplo para Armenia:
     * {"road": "Calle 7A", "neighbourhood": "Modelo", "suburb": "Fundadores", ...}
     * → dirección "Calle 7A", barrio "Modelo".
     */
    static DireccionSugerida sugerir(Map<String, String> datos) {
        if (datos == null) {
            return new DireccionSugerida(null, null, false);
        }
        String calle = primero(datos, "road", "pedestrian", "footway", "path");
        String numero = datos.get("house_number");
        String direccion = calle == null ? null : (numero == null ? calle : calle + " # " + numero);

        // "suburb" en Armenia suele ser la comuna ("Comuna Quimbaya"), que no es un barrio
        String barrio = primero(datos, "neighbourhood", "residential", "quarter");
        if (barrio == null) {
            String sector = datos.get("suburb");
            barrio = sector != null && !sector.startsWith("Comuna") ? sector : null;
        }
        return new DireccionSugerida(direccion, barrio, direccion != null && numero != null);
    }

    private static String primero(Map<String, String> datos, String... claves) {
        for (String clave : claves) {
            String valor = datos.get(clave);
            if (valor != null && !valor.isBlank()) {
                return valor.trim();
            }
        }
        return null;
    }

    /**
     * Nominatim devuelve descripciones muy largas ("Carrera 14, La Lorena, Comuna Quimbaya, Perímetro
     * Urbano Armenia, Armenia, Capital, Quindío, ..."). Para elegir basta con calle, sector y comuna.
     */
    static String resumir(String descripcion) {
        if (descripcion == null) {
            return "";
        }
        String[] partes = descripcion.split(",\\s*");
        return String.join(", ", java.util.Arrays.copyOf(partes, Math.min(3, partes.length)));
    }

    /** Respeta el límite de 1 consulta por segundo de Nominatim. */
    private synchronized void esperarTurno() {
        long espera = ultimaConsulta + PAUSA_MINIMA_MS - System.currentTimeMillis();
        if (espera > 0) {
            try {
                Thread.sleep(espera);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
        ultimaConsulta = System.currentTimeMillis();
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record LugarInverso(@JsonProperty("address") Map<String, String> direccion) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record LugarNominatim(String lat, String lon, @JsonProperty("display_name") String nombre) {
    }
}
