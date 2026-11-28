package com.nestly.foto;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

import com.nestly.comun.NestlyProperties;
import com.nestly.comun.error.NestlyException;
import com.nestly.comun.seguridad.UsuarioActual;
import com.nestly.publicacion.Publicacion;
import com.nestly.publicacion.PublicacionDtos.FotoResponse;
import com.nestly.publicacion.PublicacionRepository;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FotoService {

    private static final Pattern NOMBRE_VALIDO =
            Pattern.compile("^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png|webp)$");

    private final PublicacionRepository publicaciones;
    private final FotoStorage storage;
    private final NestlyProperties props;
    private final ProcesadorFotos procesador;

    public FotoService(PublicacionRepository publicaciones, FotoStorage storage, NestlyProperties props,
                       ProcesadorFotos procesador) {
        this.publicaciones = publicaciones;
        this.storage = storage;
        this.props = props;
        this.procesador = procesador;
    }

    @Transactional
    public List<FotoResponse> subir(Long publicacionId, List<MultipartFile> archivos, UsuarioActual actual) {
        Publicacion publicacion = buscarParaModificar(publicacionId, actual);
        List<MultipartFile> validos = archivos.stream().filter(a -> !a.isEmpty()).toList();
        if (validos.isEmpty()) {
            throw NestlyException.invalido("Selecciona al menos una foto");
        }
        int maximo = props.fotos().maxPorPublicacion();
        if (publicacion.getFotos().size() + validos.size() > maximo) {
            throw NestlyException.invalido("Cada publicación puede tener máximo " + maximo + " fotos");
        }

        // Primero se validan y reducen todas, para no guardar a medias
        List<byte[]> contenidos = new ArrayList<>();
        for (MultipartFile archivo : validos) {
            byte[] bytes = leer(archivo);
            String nombre = archivo.getOriginalFilename();
            TipoImagen.detectar(bytes).orElseThrow(() -> NestlyException.invalido(
                    "\"" + nombre + "\" no es una imagen válida (usa JPG, PNG o WEBP)"));
            contenidos.add(procesador.reducir(bytes, nombre));
        }

        List<String> guardados = new ArrayList<>();
        // Si la transacción falla, se borran los archivos que alcanzaron a guardarse
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int estado) {
                if (estado != STATUS_COMMITTED) {
                    guardados.forEach(storage::borrar);
                }
            }
        });

        int orden = publicacion.getFotos().stream().mapToInt(Foto::getOrden).max().orElse(0);
        for (int i = 0; i < contenidos.size(); i++) {
            String nombre = storage.guardar(contenidos.get(i), TipoImagen.JPEG); // todas quedan en JPG
            guardados.add(nombre);
            publicacion.getFotos().add(new Foto(publicacion, nombre, ++orden));
        }
        publicaciones.flush(); // asigna los id de las fotos nuevas
        return publicacion.getFotos().stream().map(FotoResponse::de).toList();
    }

    @Transactional
    public void eliminar(Long publicacionId, Long fotoId, UsuarioActual actual) {
        Publicacion publicacion = buscarParaModificar(publicacionId, actual);
        Foto foto = publicacion.getFotos().stream()
                .filter(f -> f.getId().equals(fotoId))
                .findFirst()
                .orElseThrow(() -> NestlyException.noEncontrado("La foto no existe"));
        publicacion.getFotos().remove(foto);
        String archivo = foto.getArchivo();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                storage.borrar(archivo);
            }
        });
    }

    public Resource cargar(String archivo) {
        if (!NOMBRE_VALIDO.matcher(archivo).matches()) {
            throw NestlyException.noEncontrado("La foto no existe");
        }
        Resource recurso = storage.cargar(archivo);
        if (recurso == null) {
            throw NestlyException.noEncontrado("La foto no existe");
        }
        return recurso;
    }

    private Publicacion buscarParaModificar(Long id, UsuarioActual actual) {
        Publicacion publicacion = publicaciones.findConFotosById(id)
                .orElseThrow(() -> NestlyException.noEncontrado("La publicación no existe o ya fue retirada"));
        if (!actual.puedeModificar(publicacion.getPropietario().getId())) {
            throw NestlyException.prohibido("Solo el dueño de la publicación puede cambiar sus fotos");
        }
        return publicacion;
    }

    private static byte[] leer(MultipartFile archivo) {
        try {
            return archivo.getBytes();
        } catch (IOException e) {
            throw NestlyException.invalido("No se pudo leer la foto " + archivo.getOriginalFilename());
        }
    }
}
