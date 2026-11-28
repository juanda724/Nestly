package com.nestly.geocodificacion;

import static org.assertj.core.api.Assertions.assertThat;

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
}
