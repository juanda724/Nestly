package com.nestly.geocodificacion;

import java.util.List;

/**
 * Convierte direcciones en coordenadas y coordenadas en direcciones.
 * Hoy: OpenStreetMap ({@link NominatimGeocodificador}). Si algún día se pasa a Google,
 * basta con otra implementación de esta interfaz.
 */
public interface Geocodificador {

    List<ResultadoGeocodificacion> buscar(String direccion);

    /** Dirección y barrio aproximados del punto donde el usuario puso el pin. */
    DireccionSugerida buscarInversa(double latitud, double longitud);

    record ResultadoGeocodificacion(double latitud, double longitud, String descripcion) {
    }

    /**
     * Sugerencia para llenar el formulario. Cualquier campo puede ser null si OpenStreetMap
     * no tiene ese dato; el número de la casa casi nunca está disponible en Colombia.
     */
    record DireccionSugerida(String direccion, String barrio, boolean incluyeNumero) {
    }
}
