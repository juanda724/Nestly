package com.nestly.comun.error;

import org.springframework.http.HttpStatus;

/**
 * Error de negocio con un mensaje pensado para mostrarse al usuario final.
 */
public class NestlyException extends RuntimeException {

    private final HttpStatus estado;

    public NestlyException(HttpStatus estado, String mensaje) {
        super(mensaje);
        this.estado = estado;
    }

    public HttpStatus getEstado() {
        return estado;
    }

    public static NestlyException noEncontrado(String mensaje) {
        return new NestlyException(HttpStatus.NOT_FOUND, mensaje);
    }

    public static NestlyException prohibido(String mensaje) {
        return new NestlyException(HttpStatus.FORBIDDEN, mensaje);
    }

    public static NestlyException invalido(String mensaje) {
        return new NestlyException(HttpStatus.BAD_REQUEST, mensaje);
    }

    public static NestlyException conflicto(String mensaje) {
        return new NestlyException(HttpStatus.CONFLICT, mensaje);
    }

    public static NestlyException noAutorizado(String mensaje) {
        return new NestlyException(HttpStatus.UNAUTHORIZED, mensaje);
    }

    public static NestlyException servicioNoDisponible(String mensaje) {
        return new NestlyException(HttpStatus.SERVICE_UNAVAILABLE, mensaje);
    }
}
