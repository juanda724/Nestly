package com.nestly.comun.error;

import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;

/**
 * Convierte los errores en respuestas JSON (formato ProblemDetail) con mensajes en español.
 */
@RestControllerAdvice
public class ManejadorErrores {

    private static final Logger log = LoggerFactory.getLogger(ManejadorErrores.class);

    @ExceptionHandler(NestlyException.class)
    ProblemDetail negocio(NestlyException ex) {
        return problema(ex.getEstado(), ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail validacion(MethodArgumentNotValidException ex) {
        Map<String, String> errores = new LinkedHashMap<>();
        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            errores.putIfAbsent(error.getField(), error.getDefaultMessage());
        }
        ex.getBindingResult().getGlobalErrors()
                .forEach(error -> errores.putIfAbsent(error.getObjectName(), error.getDefaultMessage()));
        ProblemDetail pd = problema(HttpStatus.BAD_REQUEST, "Hay datos inválidos o incompletos");
        pd.setProperty("errores", errores);
        return pd;
    }

    @ExceptionHandler(HandlerMethodValidationException.class)
    ProblemDetail validacionParametros(HandlerMethodValidationException ex) {
        return problema(HttpStatus.BAD_REQUEST, "Hay parámetros inválidos o incompletos");
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class,
            MissingServletRequestParameterException.class, MissingServletRequestPartException.class})
    ProblemDetail solicitudMalFormada(Exception ex) {
        return problema(HttpStatus.BAD_REQUEST, "La solicitud no tiene el formato esperado");
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    ProblemDetail archivoMuyGrande(MaxUploadSizeExceededException ex) {
        return problema(HttpStatus.CONTENT_TOO_LARGE, "La foto es demasiado grande (máximo 8 MB por foto)");
    }

    @ExceptionHandler(Exception.class)
    ProblemDetail inesperado(Exception ex) {
        log.error("Error inesperado", ex);
        return problema(HttpStatus.INTERNAL_SERVER_ERROR, "Ocurrió un error inesperado. Intenta de nuevo.");
    }

    private static ProblemDetail problema(HttpStatus estado, String mensaje) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(estado, mensaje);
        pd.setTitle(estado.getReasonPhrase());
        return pd;
    }
}
