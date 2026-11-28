package com.nestly.publicacion;

import java.util.List;

import com.nestly.comun.NestlyProperties;
import com.nestly.comun.error.NestlyException;
import com.nestly.comun.seguridad.UsuarioActual;
import com.nestly.foto.Foto;
import com.nestly.foto.FotoStorage;
import com.nestly.publicacion.Publicacion.TipoOperacion;
import com.nestly.publicacion.PublicacionDtos.PublicacionDetalle;
import com.nestly.publicacion.PublicacionDtos.PublicacionRequest;
import com.nestly.publicacion.PublicacionDtos.PublicacionResumen;
import com.nestly.usuario.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Service
public class PublicacionService {

    private final PublicacionRepository publicaciones;
    private final UsuarioRepository usuarios;
    private final FotoStorage fotoStorage;
    private final NestlyProperties props;

    public PublicacionService(PublicacionRepository publicaciones, UsuarioRepository usuarios,
                              FotoStorage fotoStorage, NestlyProperties props) {
        this.publicaciones = publicaciones;
        this.usuarios = usuarios;
        this.fotoStorage = fotoStorage;
        this.props = props;
    }

    @Transactional(readOnly = true)
    public List<PublicacionResumen> listar(TipoOperacion tipo) {
        List<Publicacion> resultado = tipo == null
                ? publicaciones.findAllByOrderByCreadoEnDesc()
                : publicaciones.findByTipoOperacionOrderByCreadoEnDesc(tipo);
        return resultado.stream().map(PublicacionResumen::de).toList();
    }

    @Transactional(readOnly = true)
    public PublicacionDetalle obtener(Long id) {
        return PublicacionDetalle.de(buscar(id));
    }

    @Transactional(readOnly = true)
    public List<PublicacionResumen> delUsuario(UsuarioActual actual) {
        return publicaciones.findByPropietarioIdOrderByCreadoEnDesc(actual.id()).stream()
                .map(PublicacionResumen::de).toList();
    }

    @Transactional
    public PublicacionDetalle crear(PublicacionRequest req, UsuarioActual actual) {
        var propietario = usuarios.findById(actual.id())
                .orElseThrow(() -> NestlyException.noAutorizado("Tu sesión ya no es válida. Inicia sesión de nuevo."));
        Publicacion publicacion = new Publicacion(propietario);
        aplicar(publicacion, req);
        publicaciones.save(publicacion);
        return PublicacionDetalle.de(publicacion);
    }

    @Transactional
    public PublicacionDetalle actualizar(Long id, PublicacionRequest req, UsuarioActual actual) {
        Publicacion publicacion = buscarParaModificar(id, actual);
        aplicar(publicacion, req);
        publicaciones.flush(); // para que actualizadoEn salga con el valor nuevo
        return PublicacionDetalle.de(publicacion);
    }

    /** El dueño (o un admin) quita la publicación, por ejemplo cuando ya se arrendó o vendió. */
    @Transactional
    public void eliminar(Long id, UsuarioActual actual) {
        Publicacion publicacion = buscarParaModificar(id, actual);
        List<String> archivos = publicacion.getFotos().stream().map(Foto::getArchivo).toList();
        publicaciones.delete(publicacion);
        // Los archivos se borran solo si la base de datos confirmó el borrado
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                archivos.forEach(fotoStorage::borrar);
            }
        });
    }

    private Publicacion buscar(Long id) {
        return publicaciones.findConFotosById(id)
                .orElseThrow(() -> NestlyException.noEncontrado("La publicación no existe o ya fue retirada"));
    }

    private Publicacion buscarParaModificar(Long id, UsuarioActual actual) {
        Publicacion publicacion = buscar(id);
        if (!actual.puedeModificar(publicacion.getPropietario().getId())) {
            throw NestlyException.prohibido("Solo el dueño de la publicación puede modificarla");
        }
        return publicacion;
    }

    private void aplicar(Publicacion p, PublicacionRequest req) {
        if (!props.zona().contiene(req.latitud(), req.longitud())) {
            throw NestlyException.invalido("La ubicación debe estar dentro de Armenia, Quindío");
        }
        p.setTipoOperacion(req.tipoOperacion());
        p.setTipoInmueble(req.tipoInmueble());
        p.setPrecio(req.precio());
        p.setContactoNombre(req.contactoNombre().trim());
        p.setContactoTelefono(req.contactoTelefono());
        String email = textoOpcional(req.contactoEmail());
        p.setContactoEmail(email == null ? null : email.toLowerCase());
        p.setBarrio(req.barrio().trim());
        p.setDireccion(req.direccion().trim());
        p.setNombreConjunto(textoOpcional(req.nombreConjunto()));
        p.setPiso(req.piso());
        p.setHabitaciones(req.habitaciones());
        p.setBanos(req.banos());
        p.setMetrosCuadrados(req.metrosCuadrados());
        // "Servicios incluidos" solo tiene sentido en arriendo
        p.setServiciosIncluidos(req.tipoOperacion() == TipoOperacion.ARRIENDO ? req.serviciosIncluidos() : null);
        p.setDescripcion(textoOpcional(req.descripcion()));
        p.setLatitud(req.latitud());
        p.setLongitud(req.longitud());
    }

    private static String textoOpcional(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}
