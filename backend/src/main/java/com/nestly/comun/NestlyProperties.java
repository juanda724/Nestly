package com.nestly.comun;

import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Configuración propia de Nestly (sección {@code nestly:} de application.yml).
 */
@ConfigurationProperties(prefix = "nestly")
public record NestlyProperties(
        Jwt jwt,
        Fotos fotos,
        Zona zona,
        Cors cors,
        Admin admin,
        Geocodificacion geocodificacion,
        Google google,
        Publicaciones publicaciones) {

    /**
     * @param vigenciaDias días que una publicación permanece visible antes de vencer
     * @param avisoDias    desde cuántos días antes del vencimiento se marca como "por vencer"
     */
    public record Publicaciones(int vigenciaDias, int avisoDias) {
    }

    /** Client IDs de OAuth de Google (web, Android, iOS) aceptados como audiencia del token. */
    public record Google(List<String> clientIds) {
    }

    public record Jwt(String secreto, long expiracionHoras) {
    }

    public record Fotos(String directorio, int maxPorPublicacion) {
    }

    /** Rectángulo geográfico dentro del cual se aceptan publicaciones. */
    public record Zona(double latMin, double latMax, double lngMin, double lngMax) {

        public boolean contiene(double latitud, double longitud) {
            return latitud >= latMin && latitud <= latMax
                    && longitud >= lngMin && longitud <= lngMax;
        }
    }

    public record Cors(List<String> origenes) {
    }

    public record Admin(List<String> emails) {

        public boolean esAdmin(String email) {
            return emails != null && email != null
                    && emails.stream().anyMatch(e -> e.trim().equalsIgnoreCase(email));
        }
    }

    public record Geocodificacion(String url, String userAgent, String sufijoBusqueda) {
    }
}
