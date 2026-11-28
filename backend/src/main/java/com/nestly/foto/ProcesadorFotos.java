package com.nestly.foto;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;

import com.nestly.comun.error.NestlyException;
import net.coobird.thumbnailator.Thumbnails;
import org.springframework.stereotype.Component;

/**
 * Reduce las fotos antes de guardarlas: lado mayor de máximo 1600 px, en JPG.
 * Una foto de celular de 4 a 8 MB queda en unos 200-400 KB, sin diferencia visible en pantalla.
 */
@Component
public class ProcesadorFotos {

    /** Lado mayor de la foto guardada, en píxeles. */
    static final int LADO_MAXIMO = 1600;
    static final float CALIDAD_JPG = 0.82f;

    /** Protección contra imágenes con dimensiones absurdas que agotarían la memoria al abrirlas. */
    static final int LADO_ENTRADA_MAXIMO = 12_000;
    static final long PIXELES_ENTRADA_MAXIMOS = 50_000_000L; // cubre celulares de hasta 48 MP

    /** Devuelve la foto reducida en formato JPG. */
    public byte[] reducir(byte[] original, String nombreArchivo) {
        int[] dimensiones = leerDimensiones(original, nombreArchivo);
        int ancho = dimensiones[0];
        int alto = dimensiones[1];
        if (ancho > LADO_ENTRADA_MAXIMO || alto > LADO_ENTRADA_MAXIMO
                || (long) ancho * alto > PIXELES_ENTRADA_MAXIMOS) {
            throw NestlyException.invalido(
                    "\"" + nombreArchivo + "\" tiene dimensiones demasiado grandes. Usa una foto normal de celular o cámara.");
        }

        try {
            // Thumbnailator aplica la orientación EXIF: las fotos verticales del celular no quedan acostadas
            var constructor = Thumbnails.of(new ByteArrayInputStream(original));
            BufferedImage imagen = Math.max(ancho, alto) > LADO_MAXIMO
                    ? constructor.size(LADO_MAXIMO, LADO_MAXIMO).asBufferedImage()
                    : constructor.scale(1.0).asBufferedImage(); // las pequeñas no se agrandan
            return comoJpg(sinTransparencia(imagen));
        } catch (IOException | RuntimeException e) {
            throw NestlyException.invalido("No se pudo procesar \"" + nombreArchivo + "\". Intenta con otra foto.");
        }
    }

    private static int[] leerDimensiones(byte[] original, String nombreArchivo) {
        try (ImageInputStream entrada = ImageIO.createImageInputStream(new ByteArrayInputStream(original))) {
            Iterator<ImageReader> lectores = ImageIO.getImageReaders(entrada);
            if (!lectores.hasNext()) {
                throw NestlyException.invalido("\"" + nombreArchivo + "\" no es una imagen válida (usa JPG, PNG o WEBP)");
            }
            ImageReader lector = lectores.next();
            try {
                lector.setInput(entrada);
                return new int[] {lector.getWidth(0), lector.getHeight(0)};
            } finally {
                lector.dispose();
            }
        } catch (IOException e) {
            throw NestlyException.invalido("\"" + nombreArchivo + "\" no es una imagen válida (usa JPG, PNG o WEBP)");
        }
    }

    /** JPG no admite transparencia: las zonas transparentes quedan blancas en lugar de negras. */
    private static BufferedImage sinTransparencia(BufferedImage imagen) {
        if (imagen.getType() == BufferedImage.TYPE_INT_RGB) {
            return imagen;
        }
        BufferedImage rgb = new BufferedImage(imagen.getWidth(), imagen.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D g = rgb.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, rgb.getWidth(), rgb.getHeight());
        g.drawImage(imagen, 0, 0, null);
        g.dispose();
        return rgb;
    }

    private static byte[] comoJpg(BufferedImage imagen) throws IOException {
        ImageWriter escritor = ImageIO.getImageWritersByFormatName("jpg").next();
        ImageWriteParam parametros = escritor.getDefaultWriteParam();
        parametros.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
        parametros.setCompressionQuality(CALIDAD_JPG);
        ByteArrayOutputStream salida = new ByteArrayOutputStream();
        try (ImageOutputStream destino = ImageIO.createImageOutputStream(salida)) {
            escritor.setOutput(destino);
            escritor.write(null, new IIOImage(imagen, null, null), parametros);
        } finally {
            escritor.dispose();
        }
        return salida.toByteArray();
    }
}
