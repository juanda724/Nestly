package com.nestly.publicacion;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.nestly.comun.Validaciones;
import com.nestly.foto.Foto;
import com.nestly.publicacion.Publicacion.Categoria;
import com.nestly.publicacion.Publicacion.QuienVive;
import com.nestly.publicacion.Publicacion.TipoInmueble;
import com.nestly.publicacion.Publicacion.TipoOperacion;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** Objetos de entrada y salida de las publicaciones. */
public final class PublicacionDtos {

    private PublicacionDtos() {
    }

    /**
     * Datos para crear o editar una publicación. Qué datos aplican y cuáles son obligatorios depende
     * del tipo de inmueble (ver {@link ReglasPublicacion}); los que no aplican se ignoran al guardar.
     */
    @ReglasPublicacion
    public record PublicacionRequest(
            @NotNull(message = "Indica si es arriendo o venta")
            TipoOperacion tipoOperacion,

            @NotNull(message = "Indica el tipo de inmueble")
            TipoInmueble tipoInmueble,

            @NotNull(message = "El precio es obligatorio")
            @Positive(message = "El precio debe ser mayor que cero")
            @Max(value = 100_000_000_000L, message = "El precio es demasiado alto")
            Long precio,

            @NotBlank(message = "El nombre de contacto es obligatorio")
            @Size(max = 120, message = "Máximo 120 caracteres")
            String contactoNombre,

            @NotBlank(message = "El celular de contacto es obligatorio")
            @Pattern(regexp = Validaciones.CELULAR, message = Validaciones.CELULAR_MENSAJE)
            String contactoTelefono,

            @Email(message = "El correo no es válido")
            @Size(max = 160, message = "Máximo 160 caracteres")
            String contactoEmail,

            @NotBlank(message = "El barrio es obligatorio")
            @Size(max = 120, message = "Máximo 120 caracteres")
            String barrio,

            @NotBlank(message = "La dirección es obligatoria")
            @Size(max = 200, message = "Máximo 200 caracteres")
            String direccion,

            @Size(max = 120, message = "Máximo 120 caracteres")
            String nombreConjunto,

            @Min(value = 1, message = "El piso debe ser 1 o mayor")
            @Max(value = 60, message = "El piso no es válido")
            Integer piso,

            @Min(value = 0, message = "No puede ser negativo")
            @Max(value = 30, message = "El número de habitaciones no es válido")
            Integer habitaciones,

            @Min(value = 0, message = "No puede ser negativo")
            @Max(value = 20, message = "El número de baños no es válido")
            Integer banos,

            @Min(value = 1, message = "Los metros cuadrados deben ser mayores que cero")
            @Max(value = 100_000, message = "Los metros cuadrados no son válidos")
            Integer metrosCuadrados,

            Boolean serviciosIncluidos,

            @Size(max = 2000, message = "Máximo 2000 caracteres")
            String descripcion,

            @NotNull(message = "Ubica el inmueble en el mapa")
            Double latitud,

            @NotNull(message = "Ubica el inmueble en el mapa")
            Double longitud,

            // ---- Habitaciones ----

            Boolean banoPrivado,

            Boolean amoblada,

            Boolean internetIncluido,

            Boolean alimentacionIncluida,

            @Min(value = 1, message = "Debe haber al menos una habitación disponible")
            @Max(value = 20, message = "Máximo 20 habitaciones disponibles")
            Integer habitacionesDisponibles,

            QuienVive quienVive,

            // ---- Locales y oficinas ----

            @Min(value = 0, message = "No puede ser negativo")
            @Max(value = 100, message = "El número de parqueaderos no es válido")
            Integer parqueaderos,

            @Min(value = 0, message = "No puede ser negativo")
            @Max(value = 100, message = "El número de divisiones no es válido")
            Integer divisiones,

            // ---- Solo para lotes ----

            @Positive(message = "El frente debe ser mayor que cero")
            @DecimalMax(value = "10000", message = "El frente no es válido")
            Double frenteMetros,

            @Positive(message = "El fondo debe ser mayor que cero")
            @DecimalMax(value = "10000", message = "El fondo no es válido")
            Double fondoMetros) {

        /** Los espacios alrededor del correo (frecuentes al copiar y pegar) se quitan antes de validar. */
        public PublicacionRequest {
            contactoEmail = contactoEmail == null ? null : contactoEmail.trim();
        }

        /** En arriendo es obligatorio decir si los servicios públicos están incluidos (salvo en un lote). */
        @JsonIgnore
        @AssertTrue(message = "Indica si los servicios públicos están incluidos en el arriendo")
        public boolean isServiciosIncluidosValido() {
            return tipoOperacion != TipoOperacion.ARRIENDO || tipoInmueble == TipoInmueble.LOTE
                    || serviciosIncluidos != null;
        }
    }

    /** Versión corta para pintar el mapa y la lista. */
    public record PublicacionResumen(
            Long id,
            Categoria categoria,
            TipoOperacion tipoOperacion,
            TipoInmueble tipoInmueble,
            Long precio,
            String barrio,
            Integer habitaciones,
            Integer banos,
            Integer metrosCuadrados,
            Boolean banoPrivado,
            Boolean amoblada,
            Integer habitacionesDisponibles,
            Double latitud,
            Double longitud,
            String fotoPortada,
            Instant creadoEn,
            Instant venceEn,
            boolean vencida,
            boolean porVencer) {

        public static PublicacionResumen de(Publicacion p, Vigencia vigencia) {
            String portada = p.getFotos().isEmpty() ? null : p.getFotos().getFirst().getUrl();
            return new PublicacionResumen(p.getId(), p.getCategoria(), p.getTipoOperacion(), p.getTipoInmueble(),
                    p.getPrecio(), p.getBarrio(), p.getHabitaciones(), p.getBanos(), p.getMetrosCuadrados(),
                    p.getBanoPrivado(), p.getAmoblada(), p.getHabitacionesDisponibles(),
                    p.getLatitud(), p.getLongitud(), portada,
                    p.getCreadoEn(), p.getVenceEn(), vigencia.vencida(p), vigencia.porVencer(p));
        }
    }

    /**
     * Estado de vigencia calculado en el servidor, para que la web y la app no dependan
     * de la hora del dispositivo.
     */
    public record Vigencia(Instant ahora, int avisoDias) {

        public boolean vencida(Publicacion p) {
            return p.vencida(ahora);
        }

        /** Vigente, pero vence en los próximos días de aviso. */
        public boolean porVencer(Publicacion p) {
            return !vencida(p) && p.getVenceEn().isBefore(ahora.plus(avisoDias, ChronoUnit.DAYS));
        }
    }

    public record FotoResponse(Long id, String url) {

        public static FotoResponse de(Foto f) {
            return new FotoResponse(f.getId(), f.getUrl());
        }
    }

    /** Toda la información de una publicación, incluido el contacto del dueño. */
    public record PublicacionDetalle(
            Long id,
            Long propietarioId,
            Categoria categoria,
            TipoOperacion tipoOperacion,
            TipoInmueble tipoInmueble,
            Long precio,
            String contactoNombre,
            String contactoTelefono,
            String contactoEmail,
            String barrio,
            String direccion,
            String nombreConjunto,
            Integer piso,
            Integer habitaciones,
            Integer banos,
            Integer metrosCuadrados,
            Boolean serviciosIncluidos,
            String descripcion,
            Boolean banoPrivado,
            Boolean amoblada,
            Boolean internetIncluido,
            Boolean alimentacionIncluida,
            Integer habitacionesDisponibles,
            QuienVive quienVive,
            Integer parqueaderos,
            Integer divisiones,
            Double frenteMetros,
            Double fondoMetros,
            Double latitud,
            Double longitud,
            List<FotoResponse> fotos,
            Instant creadoEn,
            Instant actualizadoEn,
            Instant venceEn,
            boolean vencida,
            boolean porVencer) {

        public static PublicacionDetalle de(Publicacion p, Vigencia vigencia) {
            return new PublicacionDetalle(p.getId(), p.getPropietario().getId(),
                    p.getCategoria(), p.getTipoOperacion(), p.getTipoInmueble(), p.getPrecio(),
                    p.getContactoNombre(), p.getContactoTelefono(), p.getContactoEmail(), p.getBarrio(), p.getDireccion(),
                    p.getNombreConjunto(), p.getPiso(), p.getHabitaciones(), p.getBanos(), p.getMetrosCuadrados(),
                    p.getServiciosIncluidos(), p.getDescripcion(),
                    p.getBanoPrivado(), p.getAmoblada(), p.getInternetIncluido(), p.getAlimentacionIncluida(),
                    p.getHabitacionesDisponibles(), p.getQuienVive(),
                    p.getParqueaderos(), p.getDivisiones(),
                    p.getFrenteMetros(), p.getFondoMetros(),
                    p.getLatitud(), p.getLongitud(),
                    p.getFotos().stream().map(FotoResponse::de).toList(),
                    p.getCreadoEn(), p.getActualizadoEn(),
                    p.getVenceEn(), vigencia.vencida(p), vigencia.porVencer(p));
        }
    }
}
