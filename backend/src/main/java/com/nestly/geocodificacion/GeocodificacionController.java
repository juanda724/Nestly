package com.nestly.geocodificacion;

import java.util.List;

import com.nestly.geocodificacion.Geocodificador.DireccionSugerida;
import com.nestly.geocodificacion.Geocodificador.ResultadoGeocodificacion;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Usado por el formulario de publicar. Requiere sesión iniciada para no abusar
 * del servicio gratuito de OpenStreetMap.
 */
@RestController
@RequestMapping("/api/geocodificacion")
public class GeocodificacionController {

    private final Geocodificador geocodificador;

    public GeocodificacionController(Geocodificador geocodificador) {
        this.geocodificador = geocodificador;
    }

    /** Busca la dirección escrita y propone dónde poner el pin. */
    @GetMapping
    public List<ResultadoGeocodificacion> buscar(@RequestParam @NotBlank @Size(min = 3, max = 200) String direccion) {
        return geocodificador.buscar(direccion);
    }

    /** Dirección y barrio aproximados del punto donde se puso el pin. */
    @GetMapping("/inversa")
    public DireccionSugerida inversa(@RequestParam double latitud, @RequestParam double longitud) {
        return geocodificador.buscarInversa(latitud, longitud);
    }
}
