package com.nestly.publicacion;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import com.nestly.comun.NestlyProperties;
import com.nestly.comun.error.NestlyException;
import com.nestly.comun.seguridad.UsuarioActual;
import com.nestly.foto.Foto;
import com.nestly.foto.FotoStorage;
import com.nestly.publicacion.Publicacion.Categoria;
import com.nestly.publicacion.Publicacion.GrupoInmueble;
import com.nestly.publicacion.Publicacion.TipoInmueble;
import com.nestly.publicacion.Publicacion.TipoOperacion;
import com.nestly.publicacion.PublicacionDtos.PublicacionDetalle;
import com.nestly.publicacion.PublicacionDtos.PublicacionRequest;
import com.nestly.publicacion.PublicacionDtos.PublicacionResumen;
import com.nestly.publicacion.PublicacionDtos.Vigencia;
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

    /**
     * Público: solo las publicaciones vigentes aparecen en el mapa.
     * "Arriendo" son los inmuebles en arriendo sin las habitaciones, que tienen su propia categoría.
     * El grupo (vivienda, local, oficina o lote) se filtra en memoria: en una sola ciudad son pocas publicaciones.
     *
     * @param categoria null para todas
     * @param grupo null para todos los tipos de inmueble
     */
    @Transactional(readOnly = true)
    public List<PublicacionResumen> listar(Categoria categoria, GrupoInmueble grupo) {
        Vigencia vigencia = vigenciaActual();
        Instant ahora = vigencia.ahora();
        List<Publicacion> resultado = categoria == null
                ? publicaciones.findByVenceEnAfterOrderByCreadoEnDesc(ahora)
                : switch (categoria) {
                    case ARRIENDO -> publicaciones.findByTipoOperacionAndTipoInmuebleNotAndVenceEnAfterOrderByCreadoEnDesc(
                            TipoOperacion.ARRIENDO, TipoInmueble.HABITACION, ahora);
                    case VENTA -> publicaciones.findByTipoOperacionAndVenceEnAfterOrderByCreadoEnDesc(
                            TipoOperacion.VENTA, ahora);
                    case HABITACION -> publicaciones.findByTipoInmuebleAndVenceEnAfterOrderByCreadoEnDesc(
                            TipoInmueble.HABITACION, ahora);
                };
        return resultado.stream()
                .filter(p -> grupo == null || p.getTipoInmueble().grupo() == grupo)
                .map(p -> PublicacionResumen.de(p, vigencia))
                .toList();
    }

    /**
     * Público. Una publicación vencida solo la ven su dueño y los administradores;
     * para los demás es como si no existiera.
     *
     * @param actual quien consulta, o null si no inició sesión
     */
    @Transactional(readOnly = true)
    public PublicacionDetalle obtener(Long id, UsuarioActual actual) {
        Vigencia vigencia = vigenciaActual();
        Publicacion publicacion = buscar(id);
        boolean puedeVerla = actual != null && actual.puedeModificar(publicacion.getPropietario().getId());
        if (vigencia.vencida(publicacion) && !puedeVerla) {
            throw NestlyException.noEncontrado("La publicación no existe o ya venció");
        }
        return PublicacionDetalle.de(publicacion, vigencia);
    }

    /** Todas las del usuario, también las vencidas, para que pueda renovarlas. */
    @Transactional(readOnly = true)
    public List<PublicacionResumen> delUsuario(UsuarioActual actual) {
        Vigencia vigencia = vigenciaActual();
        return publicaciones.findByPropietarioIdOrderByCreadoEnDesc(actual.id()).stream()
                .map(p -> PublicacionResumen.de(p, vigencia)).toList();
    }

    @Transactional
    public PublicacionDetalle crear(PublicacionRequest req, UsuarioActual actual) {
        var propietario = usuarios.findById(actual.id())
                .orElseThrow(() -> NestlyException.noAutorizado("Tu sesión ya no es válida. Inicia sesión de nuevo."));
        Vigencia vigencia = vigenciaActual();
        Publicacion publicacion = new Publicacion(propietario);
        aplicar(publicacion, req);
        publicacion.vigenteHasta(nuevoVencimiento(vigencia.ahora()));
        publicaciones.save(publicacion);
        return PublicacionDetalle.de(publicacion, vigencia);
    }

    @Transactional
    public PublicacionDetalle actualizar(Long id, PublicacionRequest req, UsuarioActual actual) {
        Publicacion publicacion = buscarParaModificar(id, actual);
        aplicar(publicacion, req);
        publicaciones.flush(); // para que actualizadoEn salga con el valor nuevo
        return PublicacionDetalle.de(publicacion, vigenciaActual());
    }

    /**
     * Deja la publicación vigente otros días de vigencia contados desde ahora.
     * No se acumulan: renovar varias veces seguidas no extiende más allá de ese plazo.
     */
    @Transactional
    public PublicacionDetalle renovar(Long id, UsuarioActual actual) {
        Publicacion publicacion = buscarParaModificar(id, actual);
        Vigencia vigencia = vigenciaActual();
        publicacion.vigenteHasta(nuevoVencimiento(vigencia.ahora()));
        publicaciones.flush();
        return PublicacionDetalle.de(publicacion, vigencia);
    }

    private Vigencia vigenciaActual() {
        return new Vigencia(Instant.now(), props.publicaciones().avisoDias());
    }

    private Instant nuevoVencimiento(Instant desde) {
        return desde.plus(props.publicaciones().vigenciaDias(), ChronoUnit.DAYS);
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
        p.setMetrosCuadrados(req.metrosCuadrados());
        // Cada tipo guarda solo sus datos, para que al cambiar de tipo no queden valores de otro
        TipoInmueble tipo = req.tipoInmueble();
        boolean habitacion = tipo == TipoInmueble.HABITACION;
        boolean oficina = tipo == TipoInmueble.OFICINA;
        boolean lote = tipo == TipoInmueble.LOTE;
        p.setPiso(lote ? null : req.piso());
        p.setHabitaciones(tipo.esViviendaCompleta() ? req.habitaciones() : null);
        p.setBanos(habitacion || lote ? null : req.banos());
        p.setBanoPrivado(habitacion ? req.banoPrivado() : null);
        p.setAmoblada(habitacion ? req.amoblada() : null);
        p.setInternetIncluido(habitacion ? req.internetIncluido() : null);
        p.setAlimentacionIncluida(habitacion ? req.alimentacionIncluida() : null);
        p.setHabitacionesDisponibles(habitacion ? req.habitacionesDisponibles() : null);
        p.setQuienVive(habitacion ? req.quienVive() : null);
        p.setParqueaderos(tipo == TipoInmueble.LOCAL || oficina ? req.parqueaderos() : null);
        p.setDivisiones(oficina ? req.divisiones() : null);
        p.setFrenteMetros(lote ? req.frenteMetros() : null);
        p.setFondoMetros(lote ? req.fondoMetros() : null);
        // "Servicios incluidos" solo tiene sentido en arriendo, y no en un lote
        boolean conServicios = req.tipoOperacion() == TipoOperacion.ARRIENDO && !lote;
        p.setServiciosIncluidos(conServicios ? req.serviciosIncluidos() : null);
        p.setDescripcion(textoOpcional(req.descripcion()));
        p.setLatitud(req.latitud());
        p.setLongitud(req.longitud());
    }

    private static String textoOpcional(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}
