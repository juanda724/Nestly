package com.nestly.geocodificacion;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;

import com.nestly.geocodificacion.Geocodificador.DireccionSugerida;
import org.junit.jupiter.api.Test;

class NominatimGeocodificadorTest {

    @Test
    void resumeLaDescripcionACalleSectorYComuna() {
        String larga = "Carrera 14, La Lorena, Comuna Quimbaya, Perímetro Urbano Armenia, Armenia, "
                + "Capital, Quindío, RAP Eje Cafetero, 630004, Colombia";
        assertThat(NominatimGeocodificador.resumir(larga)).isEqualTo("Carrera 14, La Lorena, Comuna Quimbaya");
        assertThat(NominatimGeocodificador.resumir("Parque Fundadores")).isEqualTo("Parque Fundadores");
        assertThat(NominatimGeocodificador.resumir(null)).isEmpty();
    }

    /** Datos reales que devuelve OpenStreetMap para un punto del barrio Modelo. */
    @Test
    void sugiereCalleYBarrioDeArmenia() {
        var sugerencia = NominatimGeocodificador.sugerir(Map.of(
                "road", "Calle 7A",
                "neighbourhood", "Modelo",
                "suburb", "Fundadores",
                "city_district", "Comuna Fundadores",
                "city", "Perímetro Urbano Armenia"));
        assertThat(sugerencia).isEqualTo(new DireccionSugerida("Calle 7A", "Modelo", false));
    }

    @Test
    void agregaElNumeroCuandoExiste() {
        var sugerencia = NominatimGeocodificador.sugerir(Map.of(
                "road", "Carrera 14", "house_number", "20-15", "neighbourhood", "La Lorena"));
        assertThat(sugerencia).isEqualTo(new DireccionSugerida("Carrera 14 # 20-15", "La Lorena", true));
    }

    @Test
    void noUsaLaComunaComoBarrio() {
        var sugerencia = NominatimGeocodificador.sugerir(Map.of("road", "Carrera 16", "suburb", "Comuna El Cafetero"));
        assertThat(sugerencia.barrio()).isNull();

        var conSector = NominatimGeocodificador.sugerir(Map.of("road", "Calle 50", "suburb", "La Patria"));
        assertThat(conSector.barrio()).isEqualTo("La Patria");
    }

    @Test
    void sinDatosNoSugiereNada() {
        assertThat(NominatimGeocodificador.sugerir(null)).isEqualTo(new DireccionSugerida(null, null, false));
        assertThat(NominatimGeocodificador.sugerir(Map.of("city", "Armenia")))
                .isEqualTo(new DireccionSugerida(null, null, false));
    }
}
