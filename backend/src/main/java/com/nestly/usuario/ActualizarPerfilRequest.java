package com.nestly.usuario;

import com.nestly.comun.Validaciones;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ActualizarPerfilRequest(
        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 120, message = "Máximo 120 caracteres")
        String nombre,

        @Pattern(regexp = Validaciones.CELULAR, message = Validaciones.CELULAR_MENSAJE)
        String telefono) {
}
