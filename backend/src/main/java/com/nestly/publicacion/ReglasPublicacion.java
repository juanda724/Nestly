package com.nestly.publicacion;

import static java.lang.annotation.ElementType.TYPE;
import static java.lang.annotation.RetentionPolicy.RUNTIME;

import java.lang.annotation.Retention;
import java.lang.annotation.Target;

import com.nestly.publicacion.Publicacion.TipoOperacion;
import com.nestly.publicacion.PublicacionDtos.PublicacionRequest;
import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;

/**
 * Reglas que dependen del tipo de inmueble:
 * <ul>
 *   <li>Casa, apartamento y apartaestudio: número de habitaciones y de baños.</li>
 *   <li>Habitación: baño, amoblada, internet, alimentación, cantidad disponible y quién vive en el inmueble;
 *       solo en arriendo.</li>
 *   <li>Local y oficina: área y baños.</li>
 *   <li>Lote: área.</li>
 * </ul>
 * Cada error se asocia al campo que lo causa, para que la web y la app lo muestren junto a ese campo.
 */
@Target(TYPE)
@Retention(RUNTIME)
@Constraint(validatedBy = ReglasPublicacion.Validador.class)
public @interface ReglasPublicacion {

    String message() default "Los datos de la publicación no son coherentes";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class Validador implements ConstraintValidator<ReglasPublicacion, PublicacionRequest> {

        private static final String AREA = "Indica el área en m²";

        @Override
        public boolean isValid(PublicacionRequest req, ConstraintValidatorContext ctx) {
            if (req == null || req.tipoInmueble() == null) {
                return true; // @NotNull ya lo reporta
            }
            ctx.disableDefaultConstraintViolation();
            return switch (req.tipoInmueble()) {
                case CASA, APARTAMENTO, APARTAESTUDIO -> vivienda(req, ctx);
                case HABITACION -> habitacion(req, ctx);
                case LOCAL, OFICINA -> comercial(req, ctx);
                case LOTE -> requerido(ctx, req.metrosCuadrados(), "metrosCuadrados", AREA);
            };
        }

        private static boolean vivienda(PublicacionRequest req, ConstraintValidatorContext ctx) {
            boolean valido = requerido(ctx, req.habitaciones(), "habitaciones", "El número de habitaciones es obligatorio");
            valido &= requerido(ctx, req.banos(), "banos", "El número de baños es obligatorio");
            return valido;
        }

        private static boolean habitacion(PublicacionRequest req, ConstraintValidatorContext ctx) {
            boolean valido = true;
            if (req.tipoOperacion() == TipoOperacion.VENTA) {
                valido = error(ctx, "tipoOperacion", "Las habitaciones solo se publican en arriendo");
            }
            valido &= requerido(ctx, req.banoPrivado(), "banoPrivado", "Indica si el baño es privado o compartido");
            valido &= requerido(ctx, req.amoblada(), "amoblada", "Indica si la habitación está amoblada");
            valido &= requerido(ctx, req.internetIncluido(), "internetIncluido", "Indica si el internet está incluido");
            valido &= requerido(ctx, req.alimentacionIncluida(), "alimentacionIncluida",
                    "Indica si la alimentación está incluida");
            valido &= requerido(ctx, req.habitacionesDisponibles(), "habitacionesDisponibles",
                    "Indica cuántas habitaciones hay disponibles");
            valido &= requerido(ctx, req.quienVive(), "quienVive", "Indica quién vive en el inmueble");
            return valido;
        }

        /** Local u oficina. */
        private static boolean comercial(PublicacionRequest req, ConstraintValidatorContext ctx) {
            boolean valido = requerido(ctx, req.metrosCuadrados(), "metrosCuadrados", AREA);
            valido &= requerido(ctx, req.banos(), "banos", "El número de baños es obligatorio");
            return valido;
        }

        private static boolean requerido(ConstraintValidatorContext ctx, Object valor, String campo, String mensaje) {
            return valor != null || error(ctx, campo, mensaje);
        }

        private static boolean error(ConstraintValidatorContext ctx, String campo, String mensaje) {
            ctx.buildConstraintViolationWithTemplate(mensaje).addPropertyNode(campo).addConstraintViolation();
            return false;
        }
    }
}
