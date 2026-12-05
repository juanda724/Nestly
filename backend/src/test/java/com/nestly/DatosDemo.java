package com.nestly;

import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.GradientPaint;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import javax.imageio.ImageIO;

import com.nestly.foto.Foto;
import com.nestly.foto.FotoStorage;
import com.nestly.foto.TipoImagen;
import com.nestly.publicacion.Publicacion;
import com.nestly.publicacion.Publicacion.QuienVive;
import com.nestly.publicacion.Publicacion.TipoInmueble;
import com.nestly.publicacion.Publicacion.TipoOperacion;
import com.nestly.publicacion.PublicacionRepository;
import com.nestly.usuario.Usuario;
import com.nestly.usuario.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Datos de ejemplo del modo demo. Las cuentas de prueba son:
 * demo@nestly.co y admin@nestly.co, ambas con la contraseña "demo12345".
 */
@Component
@Profile("demo")
public class DatosDemo implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DatosDemo.class);
    private static final String CLAVE_DEMO = "demo12345";

    private final UsuarioRepository usuarios;
    private final PublicacionRepository publicaciones;
    private final PasswordEncoder passwordEncoder;
    private final FotoStorage fotos;

    public DatosDemo(UsuarioRepository usuarios, PublicacionRepository publicaciones,
                     PasswordEncoder passwordEncoder, FotoStorage fotos) {
        this.usuarios = usuarios;
        this.publicaciones = publicaciones;
        this.passwordEncoder = passwordEncoder;
        this.fotos = fotos;
    }

    private record Ejemplo(TipoOperacion operacion, TipoInmueble inmueble, long precio, String barrio,
                           String direccion, String conjunto, Integer piso, Integer habitaciones, Integer banos,
                           Integer metros, Boolean servicios, String descripcion, double lat, double lng,
                           Color color, DatosDelTipo datos) {
    }

    /** Datos que solo tienen algunos tipos de inmueble. */
    private sealed interface DatosDelTipo permits Cuarto, Comercial, Terreno {
    }

    /** Datos propios de una habitación. */
    private record Cuarto(boolean banoPrivado, boolean amoblada, boolean internet, boolean alimentacion,
                          int disponibles, QuienVive quienVive) implements DatosDelTipo {
    }

    /** Datos opcionales de un local o de una oficina (las divisiones son solo de oficinas). */
    private record Comercial(Integer parqueaderos, Integer divisiones) implements DatosDelTipo {
    }

    /** Medidas opcionales de un lote. */
    private record Terreno(Double frente, Double fondo) implements DatosDelTipo {
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (usuarios.count() > 0) {
            return;
        }
        Usuario demo = usuarios.save(new Usuario("Laura Restrepo", "demo@nestly.co",
                passwordEncoder.encode(CLAVE_DEMO), "3001234567"));
        Usuario admin = new Usuario("Administrador Nestly", "admin@nestly.co",
                passwordEncoder.encode(CLAVE_DEMO), "3109876543");
        admin.setRol(Usuario.Rol.ADMIN);
        usuarios.save(admin);

        List<Ejemplo> ejemplos = List.of(
                new Ejemplo(TipoOperacion.ARRIENDO, TipoInmueble.APARTAMENTO, 1_200_000, "La Castellana",
                        "Carrera 14 # 8N-25", "Conjunto Los Robles", 4, 3, 2, 78, false,
                        "Apartamento iluminado con balcón, cocina integral y parqueadero cubierto.",
                        4.5480, -75.6612, new Color(0x2563eb), null),
                new Ejemplo(TipoOperacion.ARRIENDO, TipoInmueble.APARTAESTUDIO, 750_000, "Centro",
                        "Calle 21 # 15-30", null, 2, 1, 1, 32, true,
                        "Apartaestudio amoblado a dos cuadras de la plaza de Bolívar. Servicios incluidos.",
                        4.5334, -75.6744, new Color(0x0891b2), null),
                new Ejemplo(TipoOperacion.VENTA, TipoInmueble.CASA, 420_000_000, "Laureles",
                        "Calle 2N # 13-40", null, null, 4, 3, 160, null,
                        "Casa de dos niveles con patio, estudio y garaje para dos carros.",
                        4.5530, -75.6585, new Color(0xdc2626), null),
                new Ejemplo(TipoOperacion.VENTA, TipoInmueble.APARTAMENTO, 280_000_000, "Granada",
                        "Carrera 19 # 25-60", "Torres de Granada", 8, 3, 2, 85, null,
                        "Apartamento en piso alto con vista a la cordillera. Conjunto con piscina.",
                        4.5385, -75.6790, new Color(0xb45309), null),
                new Ejemplo(TipoOperacion.ARRIENDO, TipoInmueble.CASA, 1_800_000, "Los Profesionales",
                        "Carrera 23 # 4N-12", null, null, 4, 3, 140, false,
                        "Casa familiar en sector residencial tranquilo, cerca a colegios.",
                        4.5560, -75.6680, new Color(0x0d9488), null),
                new Ejemplo(TipoOperacion.VENTA, TipoInmueble.APARTAESTUDIO, 165_000_000, "El Bosque",
                        "Avenida Bolívar # 1N-80", "Edificio Bolívar Real", 5, 1, 1, 38, null,
                        "Ideal para inversión: cerca a universidades y centros comerciales.",
                        4.5440, -75.6700, new Color(0xbe123c), null),
                new Ejemplo(TipoOperacion.ARRIENDO, TipoInmueble.APARTAMENTO, 950_000, "La Patria",
                        "Calle 50 # 20-15", "Conjunto La Patria", 1, 2, 1, 55, true,
                        "Primer piso con patio de ropas independiente. Administración incluida.",
                        4.5120, -75.6900, new Color(0x059669), null),
                new Ejemplo(TipoOperacion.ARRIENDO, TipoInmueble.HABITACION, 550_000, "La Castellana",
                        "Carrera 15 # 12N-40", null, 2, null, null, 12, true,
                        "Habitación con escritorio y buena luz, ideal para estudiantes.",
                        4.5545, -75.6595, new Color(0x7c3aed),
                        new Cuarto(true, true, true, false, 2, QuienVive.ESTUDIANTES)),
                new Ejemplo(TipoOperacion.ARRIENDO, TipoInmueble.HABITACION, 700_000, "Centro",
                        "Calle 18 # 16-22", null, null, null, null, null, true,
                        "Habitación en casa de familia con desayuno y comida incluidos.",
                        4.5360, -75.6725, new Color(0x9333ea),
                        new Cuarto(false, true, true, true, 1, QuienVive.FAMILIA)),
                new Ejemplo(TipoOperacion.ARRIENDO, TipoInmueble.LOCAL, 2_500_000, "Centro",
                        "Carrera 14 # 18-35", null, 1, null, 1, 45, false,
                        "Local a la calle sobre vía principal, con alto flujo peatonal. Esquinero.",
                        4.5352, -75.6762, new Color(0x1d4ed8),
                        new Comercial(null, null)),
                new Ejemplo(TipoOperacion.VENTA, TipoInmueble.OFICINA, 320_000_000, "La Castellana",
                        "Avenida Bolívar # 14N-50", "Edificio Bolívar Empresarial", 6, null, 2, 80, null,
                        "Oficina sin amoblar, con recepción, sala de juntas y vista a la avenida.",
                        4.5505, -75.6640, new Color(0x991b1b),
                        new Comercial(1, 3)),
                new Ejemplo(TipoOperacion.VENTA, TipoInmueble.LOTE, 180_000_000, "Puerto Espejo",
                        "Calle 60 # 25-10", null, null, null, null, 300, null,
                        "Lote esquinero de uso residencial, con terreno inclinado y servicios de agua, luz y "
                                + "alcantarillado. Tiene licencia para construir vivienda de dos pisos.",
                        4.5050, -75.7000, new Color(0x4d7c0f),
                        new Terreno(12.0, 25.0)));

        // Días desde que se publicó cada ejemplo, para ver "hoy", "ayer", "hace N días" y "hace 1 mes".
        // La 2.ª ya venció (no sale en el mapa) y la 5.ª vence en 3 días: los vencimientos son a los 60 días.
        int[] publicadaHace = {0, 62, 1, 4, 57, 9, 15, 2, 23, 6, 35, 12};
        Instant ahora = Instant.now();
        int numero = 0;
        for (Ejemplo e : ejemplos) {
            numero++;
            Publicacion p = new Publicacion(demo);
            p.setTipoOperacion(e.operacion());
            p.setTipoInmueble(e.inmueble());
            p.setPrecio(e.precio());
            p.setContactoNombre(demo.getNombre());
            p.setContactoTelefono(demo.getTelefono());
            // Algunas publicaciones comparten correo y otras no, como pasaría con usuarios reales
            if (e.operacion() == TipoOperacion.VENTA) {
                p.setContactoEmail(demo.getEmail());
            }
            p.setBarrio(e.barrio());
            p.setDireccion(e.direccion());
            p.setNombreConjunto(e.conjunto());
            p.setPiso(e.piso());
            p.setHabitaciones(e.habitaciones());
            p.setBanos(e.banos());
            p.setMetrosCuadrados(e.metros());
            p.setServiciosIncluidos(e.servicios());
            p.setDescripcion(e.descripcion());
            switch (e.datos()) {
                case Cuarto c -> {
                    p.setBanoPrivado(c.banoPrivado());
                    p.setAmoblada(c.amoblada());
                    p.setInternetIncluido(c.internet());
                    p.setAlimentacionIncluida(c.alimentacion());
                    p.setHabitacionesDisponibles(c.disponibles());
                    p.setQuienVive(c.quienVive());
                }
                case Comercial c -> {
                    p.setParqueaderos(c.parqueaderos());
                    p.setDivisiones(c.divisiones());
                }
                case Terreno t -> {
                    p.setFrenteMetros(t.frente());
                    p.setFondoMetros(t.fondo());
                }
                case null -> { }
            }
            p.setLatitud(e.lat());
            p.setLongitud(e.lng());
            for (int i = 1; i <= 2; i++) {
                String archivo = fotos.guardar(imagen(e.color(), i == 2), TipoImagen.PNG);
                p.getFotos().add(new Foto(p, archivo, i));
            }
            Instant publicada = ahora.minus(numero <= publicadaHace.length ? publicadaHace[numero - 1] : 0, ChronoUnit.DAYS);
            p.publicadaEl(publicada);
            p.vigenteHasta(publicada.plus(60, ChronoUnit.DAYS));
            publicaciones.save(p);
        }
        log.info("Modo demo: {} publicaciones de ejemplo. Cuentas: demo@nestly.co y admin@nestly.co (clave {})",
                ejemplos.size(), CLAVE_DEMO);
    }

    /** Ilustración sencilla de una casa, para que las publicaciones de ejemplo tengan foto. */
    private static byte[] imagen(Color color, boolean variante) {
        int ancho = 800;
        int alto = 500;
        BufferedImage img = new BufferedImage(ancho, alto, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        Color claro = variante ? color.darker() : color.brighter();
        g.setPaint(new GradientPaint(0, 0, claro, ancho, alto, color));
        g.fillRect(0, 0, ancho, alto);
        g.setColor(new Color(255, 255, 255, 230));
        g.fillRect(280, 230, 240, 180);
        g.fillPolygon(new int[] {250, 400, 550}, new int[] {240, 110, 240}, 3);
        g.setColor(color.darker());
        g.fillRect(375, 320, 50, 90);
        g.setStroke(new BasicStroke(6));
        g.drawRect(305, 260, 50, 45);
        g.drawRect(445, 260, 50, 45);
        g.dispose();
        try (ByteArrayOutputStream salida = new ByteArrayOutputStream()) {
            ImageIO.write(img, "png", salida);
            return salida.toByteArray();
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }
}
