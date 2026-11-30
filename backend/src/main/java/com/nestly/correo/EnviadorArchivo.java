package com.nestly.correo;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Para desarrollo: en lugar de enviar el correo, lo guarda como archivo .html que se puede abrir
 * en el navegador. Se usa cuando no hay servidor SMTP configurado, así nunca se envían correos
 * reales por accidente mientras se prueba.
 */
public class EnviadorArchivo implements EnviadorCorreos {

    private static final Logger log = LoggerFactory.getLogger(EnviadorArchivo.class);
    private static final DateTimeFormatter MARCA = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss-SSS");

    private final Path carpeta;

    public EnviadorArchivo(Path carpeta) {
        this.carpeta = carpeta.toAbsolutePath().normalize();
    }

    @Override
    public void enviar(Correo correo) {
        String nombre = MARCA.format(LocalDateTime.now()) + "_" + correo.para().replaceAll("[^A-Za-z0-9.@_-]", "_") + ".html";
        String encabezado = "<!--\nPara: " + correo.para() + "\nAsunto: " + correo.asunto().replace("--", "- -") + "\n-->\n";
        try {
            Files.createDirectories(carpeta);
            Path archivo = carpeta.resolve(nombre);
            Files.writeString(archivo, encabezado + correo.html(), StandardCharsets.UTF_8);
            log.info("Correo de prueba (no enviado) para {}: \"{}\" -> {}", correo.para(), correo.asunto(), archivo);
        } catch (IOException e) {
            throw new CorreoNoEnviadoException("No se pudo guardar el correo de prueba", e);
        }
    }
}
