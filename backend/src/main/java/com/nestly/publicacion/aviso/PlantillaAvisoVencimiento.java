package com.nestly.publicacion.aviso;

import java.text.NumberFormat;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

import com.nestly.correo.EnviadorCorreos.Correo;
import com.nestly.publicacion.Publicacion;
import com.nestly.publicacion.Publicacion.TipoOperacion;
import com.nestly.usuario.Usuario;
import org.springframework.web.util.HtmlUtils;

/** Arma el correo (texto y HTML) que avisa que una o varias publicaciones están por vencer. */
public final class PlantillaAvisoVencimiento {

    private static final Locale ESPANOL = Locale.of("es", "CO");
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("d 'de' MMMM 'de' yyyy", ESPANOL);
    private static final ZoneId COLOMBIA = ZoneId.of("America/Bogota");

    private PlantillaAvisoVencimiento() {
    }

    public static Correo crear(Usuario dueno, List<Publicacion> publicaciones, String urlWeb) {
        boolean varias = publicaciones.size() > 1;
        String asunto = varias
                ? "Tienes " + publicaciones.size() + " publicaciones en Nestly por vencer"
                : "Tu publicación en Nestly vence el " + fecha(publicaciones.getFirst());
        String enlace = urlWeb.replaceAll("/$", "") + "/mis-publicaciones";
        String saludo = "Hola " + primerNombre(dueno.getNombre()) + ",";
        String intro = varias
                ? "Estas publicaciones vencen pronto. Al vencer dejan de aparecer en el mapa:"
                : "Esta publicación vence pronto. Al vencer deja de aparecer en el mapa:";
        String cierre = "Si el inmueble sigue disponible, renueva la publicación por 60 días más. "
                + "Si ya se arrendó o vendió, puedes retirarla desde el mismo lugar.";

        String texto = saludo + "\n\n" + intro + "\n\n"
                + publicaciones.stream().map(p -> "- " + descripcion(p) + ": vence el " + fecha(p))
                        .collect(Collectors.joining("\n"))
                + "\n\n" + cierre + "\n\nIr a Mis publicaciones: " + enlace
                + "\n\n--\nRecibes este correo porque publicaste un inmueble en Nestly.";

        String filas = publicaciones.stream().map(p -> """
                <tr>
                  <td style="padding:12px 0;border-bottom:1px solid #e5e8ec">
                    <strong style="color:#1f2937">%s</strong><br>
                    <span style="color:#5b6472">%s</span><br>
                    <span style="color:#92400e;font-weight:bold">Vence el %s</span>
                  </td>
                </tr>""".formatted(e(descripcion(p)), e(precio(p)), e(fecha(p))))
                .collect(Collectors.joining());

        String html = """
                <!doctype html>
                <html lang="es">
                <head><meta charset="utf-8"><title>%s</title></head>
                <body style="margin:0;padding:24px;background:#f6f7f9;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5">
                  <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #d9dee5;border-radius:12px">
                    <tr><td style="padding:20px 24px;border-bottom:1px solid #e5e8ec">
                      <span style="font-size:22px;font-weight:bold;color:#0f766e">Nestly</span>
                    </td></tr>
                    <tr><td style="padding:24px">
                      <p style="margin:0 0 12px;color:#1f2937">%s</p>
                      <p style="margin:0 0 8px;color:#1f2937">%s</p>
                      <table role="presentation" width="100%%" cellpadding="0" cellspacing="0">%s</table>
                      <p style="margin:20px 0;color:#1f2937">%s</p>
                      <p style="margin:0 0 8px">
                        <a href="%s" style="display:inline-block;padding:12px 20px;background:#0f766e;color:#ffffff;text-decoration:none;font-weight:bold;border-radius:8px">Ir a Mis publicaciones</a>
                      </p>
                    </td></tr>
                    <tr><td style="padding:16px 24px;border-top:1px solid #e5e8ec;font-size:13px;color:#5b6472">
                      Recibes este correo porque publicaste un inmueble en Nestly.
                    </td></tr>
                  </table>
                </body>
                </html>
                """.formatted(e(asunto), e(saludo), e(intro), filas, e(cierre), e(enlace));

        return new Correo(dueno.getEmail(), asunto, texto, html);
    }

    /** "Apartamento en arriendo, La Castellana" */
    private static String descripcion(Publicacion p) {
        String inmueble = switch (p.getTipoInmueble()) {
            case CASA -> "Casa";
            case APARTAMENTO -> "Apartamento";
            case APARTAESTUDIO -> "Apartaestudio";
            case HABITACION -> "Habitación";
            case LOCAL -> "Local";
            case OFICINA -> "Oficina";
            case LOTE -> "Lote";
        };
        String operacion = p.getTipoOperacion() == TipoOperacion.ARRIENDO ? "en arriendo" : "en venta";
        return inmueble + " " + operacion + ", " + p.getBarrio();
    }

    private static String precio(Publicacion p) {
        NumberFormat formato = NumberFormat.getIntegerInstance(ESPANOL);
        String valor = "$ " + formato.format(p.getPrecio());
        return p.getTipoOperacion() == TipoOperacion.ARRIENDO ? valor + " / mes" : valor;
    }

    private static String fecha(Publicacion p) {
        return FECHA.format(p.getVenceEn().atZone(COLOMBIA));
    }

    private static String primerNombre(String nombre) {
        String limpio = nombre == null ? "" : nombre.trim();
        return limpio.isEmpty() ? "" : limpio.split("\\s+")[0];
    }

    /** Los datos escritos por usuarios se escapan para que no se interpreten como HTML. */
    private static String e(String texto) {
        return HtmlUtils.htmlEscape(texto, "UTF-8");
    }
}
