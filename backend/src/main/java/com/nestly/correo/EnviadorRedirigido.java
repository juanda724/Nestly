package com.nestly.correo;

/**
 * Para pruebas: envía todos los correos a una sola dirección y anota en el asunto a quién iban.
 * Evita escribirle a personas reales (o a cuentas ficticias de otros dominios) mientras se prueba.
 */
public class EnviadorRedirigido implements EnviadorCorreos {

    private final EnviadorCorreos real;
    private final String destino;

    public EnviadorRedirigido(EnviadorCorreos real, String destino) {
        this.real = real;
        this.destino = destino;
    }

    @Override
    public void enviar(Correo correo) {
        real.enviar(new Correo(destino, "[Para " + correo.para() + "] " + correo.asunto(), correo.texto(), correo.html()));
    }
}
