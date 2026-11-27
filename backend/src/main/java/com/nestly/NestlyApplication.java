package com.nestly;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class NestlyApplication {

    public static void main(String[] args) {
        SpringApplication.run(NestlyApplication.class, args);
    }
}
