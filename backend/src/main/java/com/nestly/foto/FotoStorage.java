package com.nestly.foto;

import org.springframework.core.io.Resource;

/**
 * Dónde se guardan los archivos de las fotos.
 * Hoy: disco local ({@link AlmacenamientoLocal}). Mañana: la nube, sin tocar el resto del código.
 */
public interface FotoStorage {

    /** Guarda la imagen y devuelve el nombre de archivo asignado. */
    String guardar(byte[] contenido, TipoImagen tipo);

    /** Devuelve el archivo, o {@code null} si no existe. */
    Resource cargar(String archivo);

    void borrar(String archivo);
}
