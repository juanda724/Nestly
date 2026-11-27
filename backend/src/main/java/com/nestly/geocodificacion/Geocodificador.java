package com.nestly.geocodificacion;

import java.util.List;

/**
 * Convierte una dirección escrita en coordenadas.
 * Hoy: OpenStreetMap ({@link NominatimGeocodificador}). Si algún día se pasa a Google,
 * basta con otra implementación de esta interfaz.
 */
public interface Geocodificador {

    List<ResultadoGeocodificacion> buscar(String direccion);

    record ResultadoGeocodificacion(double latitud, double longitud, String descripcion) {
    }
}
