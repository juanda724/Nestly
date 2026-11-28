package com.nestly.foto;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.awt.Color;
import java.awt.GradientPaint;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Random;

import javax.imageio.ImageIO;

import com.nestly.comun.error.NestlyException;
import org.junit.jupiter.api.Test;

class ProcesadorFotosTest {

    private final ProcesadorFotos procesador = new ProcesadorFotos();

    /** Imagen con degradado y ruido, para que pese como una foto real y no como un color plano. */
    private static byte[] foto(int ancho, int alto, String formato, int tipo) throws IOException {
        BufferedImage imagen = new BufferedImage(ancho, alto, tipo);
        Graphics2D g = imagen.createGraphics();
        g.setPaint(new GradientPaint(0, 0, new Color(30, 120, 200), ancho, alto, new Color(220, 140, 40)));
        g.fillRect(0, 0, ancho, alto);
        Random azar = new Random(7);
        for (int i = 0; i < ancho * alto / 50; i++) {
            imagen.setRGB(azar.nextInt(ancho), azar.nextInt(alto), azar.nextInt());
        }
        g.dispose();
        ByteArrayOutputStream salida = new ByteArrayOutputStream();
        ImageIO.write(imagen, formato, salida);
        return salida.toByteArray();
    }

    private static BufferedImage leer(byte[] bytes) throws IOException {
        return ImageIO.read(new ByteArrayInputStream(bytes));
    }

    @Test
    void reduceUnaFotoGrandeA1600PxEnJpg() throws IOException {
        byte[] original = foto(4000, 3000, "jpg", BufferedImage.TYPE_INT_RGB);
        byte[] reducida = procesador.reducir(original, "sala.jpg");

        BufferedImage resultado = leer(reducida);
        assertThat(resultado.getWidth()).isEqualTo(1600);
        assertThat(resultado.getHeight()).isEqualTo(1200); // conserva la proporción
        assertThat(TipoImagen.detectar(reducida)).contains(TipoImagen.JPEG);
        assertThat(reducida.length).isLessThan(original.length / 3);
    }

    @Test
    void lasFotosVerticalesUsanElLadoMayor() throws IOException {
        BufferedImage resultado = leer(procesador.reducir(foto(1500, 3000, "jpg", BufferedImage.TYPE_INT_RGB), "v.jpg"));
        assertThat(resultado.getHeight()).isEqualTo(1600);
        assertThat(resultado.getWidth()).isEqualTo(800);
    }

    /**
     * Los celulares guardan muchas fotos verticales "acostadas" y anotan en el EXIF que hay que girarlas
     * (orientación 6 = girar 90°). La foto guardada debe quedar ya derecha.
     */
    @Test
    void respetaLaOrientacionExifDeLosCelulares() throws IOException {
        byte[] acostada = foto(400, 200, "jpg", BufferedImage.TYPE_INT_RGB);
        byte[] conExif = agregarOrientacionExif(acostada, 6);

        BufferedImage resultado = leer(procesador.reducir(conExif, "vertical.jpg"));
        assertThat(resultado.getWidth()).isEqualTo(200);
        assertThat(resultado.getHeight()).isEqualTo(400);
    }

    /** Inserta un bloque EXIF mínimo (solo la etiqueta Orientation) justo después del inicio del JPG. */
    private static byte[] agregarOrientacionExif(byte[] jpg, int orientacion) {
        byte[] tiff = {
            'I', 'I', 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, // cabecera TIFF, primer IFD en el byte 8
            0x01, 0x00,                                   // 1 entrada
            0x12, 0x01, 0x03, 0x00, 0x01, 0x00, 0x00, 0x00, (byte) orientacion, 0x00, 0x00, 0x00, // Orientation
            0x00, 0x00, 0x00, 0x00                        // sin más IFD
        };
        byte[] encabezadoExif = {'E', 'x', 'i', 'f', 0, 0};
        int largo = 2 + encabezadoExif.length + tiff.length;
        ByteArrayOutputStream salida = new ByteArrayOutputStream();
        salida.write(jpg, 0, 2); // SOI (FF D8)
        salida.write(0xFF);
        salida.write(0xE1); // APP1
        salida.write(largo >> 8);
        salida.write(largo & 0xFF);
        salida.write(encabezadoExif, 0, encabezadoExif.length);
        salida.write(tiff, 0, tiff.length);
        salida.write(jpg, 2, jpg.length - 2);
        return salida.toByteArray();
    }

    @Test
    void noAgrandaLasFotosPequenas() throws IOException {
        BufferedImage resultado = leer(procesador.reducir(foto(800, 600, "png", BufferedImage.TYPE_INT_RGB), "p.png"));
        assertThat(resultado.getWidth()).isEqualTo(800);
        assertThat(resultado.getHeight()).isEqualTo(600);
    }

    @Test
    void lasZonasTransparentesQuedanBlancas() throws IOException {
        BufferedImage transparente = new BufferedImage(100, 100, BufferedImage.TYPE_INT_ARGB); // todo transparente
        ByteArrayOutputStream salida = new ByteArrayOutputStream();
        ImageIO.write(transparente, "png", salida);

        BufferedImage resultado = leer(procesador.reducir(salida.toByteArray(), "logo.png"));
        Color centro = new Color(resultado.getRGB(50, 50));
        assertThat(centro.getRed()).isGreaterThan(245);
        assertThat(centro.getGreen()).isGreaterThan(245);
        assertThat(centro.getBlue()).isGreaterThan(245);
    }

    @Test
    void rechazaDimensionesAbsurdas() throws IOException {
        byte[] enorme = foto(13_000, 10, "png", BufferedImage.TYPE_INT_RGB);
        assertThatThrownBy(() -> procesador.reducir(enorme, "rara.png"))
                .isInstanceOf(NestlyException.class)
                .hasMessageContaining("dimensiones demasiado grandes");
    }

    @Test
    void rechazaArchivosQueNoSonImagenes() {
        assertThatThrownBy(() -> procesador.reducir("texto".getBytes(), "falsa.jpg"))
                .isInstanceOf(NestlyException.class)
                .hasMessageContaining("no es una imagen válida");
    }

    @Test
    void puedeLeerFotosWebp() {
        // Java no trae lector de WEBP; lo aporta la librería TwelveMonkeys
        assertThat(ImageIO.getImageReadersByFormatName("webp").hasNext()).isTrue();
    }
}
