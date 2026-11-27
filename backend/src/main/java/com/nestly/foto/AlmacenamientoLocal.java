package com.nestly.foto;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

import com.nestly.comun.NestlyProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;

/** Guarda las fotos en una carpeta del computador (por defecto backend/data/fotos). */
@Component
public class AlmacenamientoLocal implements FotoStorage {

    private static final Logger log = LoggerFactory.getLogger(AlmacenamientoLocal.class);

    private final Path directorio;

    public AlmacenamientoLocal(NestlyProperties props) {
        this.directorio = Path.of(props.fotos().directorio()).toAbsolutePath().normalize();
        try {
            Files.createDirectories(directorio);
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo crear la carpeta de fotos " + directorio, e);
        }
        log.info("Fotos guardadas en {}", directorio);
    }

    @Override
    public String guardar(byte[] contenido, TipoImagen tipo) {
        String archivo = UUID.randomUUID() + "." + tipo.extension();
        try {
            Files.write(resolver(archivo), contenido);
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo guardar la foto", e);
        }
        return archivo;
    }

    @Override
    public Resource cargar(String archivo) {
        Path ruta = resolver(archivo);
        return Files.isRegularFile(ruta) ? new FileSystemResource(ruta) : null;
    }

    @Override
    public void borrar(String archivo) {
        try {
            Files.deleteIfExists(resolver(archivo));
        } catch (IOException e) {
            log.warn("No se pudo borrar la foto {}", archivo, e);
        }
    }

    /** Evita rutas como "../../otro-archivo". */
    private Path resolver(String archivo) {
        Path ruta = directorio.resolve(archivo).normalize();
        if (!ruta.getParent().equals(directorio)) {
            throw new IllegalArgumentException("Nombre de archivo no válido");
        }
        return ruta;
    }
}
