package com.nestly;

import org.springframework.boot.SpringApplication;

/**
 * Arranca la API en modo demo: base de datos H2 en memoria y datos de ejemplo.
 * No requiere PostgreSQL. Uso: {@code mvn spring-boot:test-run}
 */
public class NestlyDemoApplication {

    public static void main(String[] args) {
        SpringApplication.from(NestlyApplication::main)
                .withAdditionalProfiles("demo")
                .run(args);
    }
}
