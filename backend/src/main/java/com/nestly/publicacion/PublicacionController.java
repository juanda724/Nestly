package com.nestly.publicacion;

import java.util.List;

import com.nestly.comun.seguridad.UsuarioActual;
import com.nestly.publicacion.Publicacion.Categoria;
import com.nestly.publicacion.Publicacion.GrupoInmueble;
import com.nestly.publicacion.Publicacion.TipoOperacion;
import com.nestly.publicacion.PublicacionDtos.PublicacionDetalle;
import com.nestly.publicacion.PublicacionDtos.PublicacionRequest;
import com.nestly.publicacion.PublicacionDtos.PublicacionResumen;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/publicaciones")
public class PublicacionController {

    private final PublicacionService servicio;

    public PublicacionController(PublicacionService servicio) {
        this.servicio = servicio;
    }

    /**
     * Público. Filtros opcionales y combinables: ?categoria=ARRIENDO, VENTA o HABITACION
     * y ?grupo=VIVIENDA, LOCAL, OFICINA o LOTE.
     * Se acepta también ?tipo=ARRIENDO o VENTA, el nombre anterior de categoria, con el mismo significado.
     */
    @GetMapping
    public List<PublicacionResumen> listar(@RequestParam(required = false) Categoria categoria,
                                           @RequestParam(required = false) GrupoInmueble grupo,
                                           @RequestParam(required = false) TipoOperacion tipo) {
        if (categoria == null && tipo != null) {
            categoria = tipo == TipoOperacion.VENTA ? Categoria.VENTA : Categoria.ARRIENDO;
        }
        return servicio.listar(categoria, grupo);
    }

    /** Publicaciones de quien tiene la sesión iniciada. */
    @GetMapping("/mias")
    public List<PublicacionResumen> mias(@AuthenticationPrincipal Jwt jwt) {
        return servicio.delUsuario(UsuarioActual.de(jwt));
    }

    /** Público: detalle con fotos y contacto. Si está vencida, solo la ven su dueño y los administradores. */
    @GetMapping("/{id}")
    public PublicacionDetalle obtener(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return servicio.obtener(id, jwt == null ? null : UsuarioActual.de(jwt));
    }

    /** Deja la publicación vigente otros 60 días desde hoy. */
    @PostMapping("/{id}/renovar")
    public PublicacionDetalle renovar(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return servicio.renovar(id, UsuarioActual.de(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PublicacionDetalle crear(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PublicacionRequest req) {
        return servicio.crear(req, UsuarioActual.de(jwt));
    }

    @PutMapping("/{id}")
    public PublicacionDetalle actualizar(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                         @Valid @RequestBody PublicacionRequest req) {
        return servicio.actualizar(id, req, UsuarioActual.de(jwt));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        servicio.eliminar(id, UsuarioActual.de(jwt));
    }
}
