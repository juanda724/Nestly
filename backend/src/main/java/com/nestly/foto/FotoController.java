package com.nestly.foto;

import java.time.Duration;
import java.util.List;

import com.nestly.comun.seguridad.UsuarioActual;
import com.nestly.publicacion.PublicacionDtos.FotoResponse;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class FotoController {

    private final FotoService servicio;

    public FotoController(FotoService servicio) {
        this.servicio = servicio;
    }

    /** Sube una o varias fotos (campo multipart "fotos"). Devuelve todas las fotos de la publicación. */
    @PostMapping(path = "/api/publicaciones/{id}/fotos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public List<FotoResponse> subir(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                    @RequestParam("fotos") List<MultipartFile> fotos) {
        return servicio.subir(id, fotos, UsuarioActual.de(jwt));
    }

    @DeleteMapping("/api/publicaciones/{id}/fotos/{fotoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @PathVariable Long fotoId) {
        servicio.eliminar(id, fotoId, UsuarioActual.de(jwt));
    }

    /** Público: devuelve el archivo de la foto. */
    @GetMapping("/api/fotos/{archivo}")
    public ResponseEntity<Resource> ver(@PathVariable String archivo) {
        Resource recurso = servicio.cargar(archivo);
        MediaType tipo = TipoImagen.porExtension(archivo).map(TipoImagen::mediaType)
                .orElse(MediaType.APPLICATION_OCTET_STREAM);
        return ResponseEntity.ok()
                .contentType(tipo)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic())
                .body(recurso);
    }
}
