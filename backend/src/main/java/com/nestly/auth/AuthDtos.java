package com.nestly.auth;

import com.nestly.comun.Validaciones;
import com.nestly.usuario.UsuarioResponse;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Objetos de entrada y salida del registro y el inicio de sesión. */
public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegistroRequest(
            @NotBlank(message = "El nombre es obligatorio")
            @Size(max = 120, message = "Máximo 120 caracteres")
            String nombre,

            @NotBlank(message = "El correo es obligatorio")
            @Email(message = "El correo no es válido")
            @Size(max = 160, message = "Máximo 160 caracteres")
            String email,

            @NotBlank(message = "La contraseña es obligatoria")
            @Size(min = 8, max = 72, message = "La contraseña debe tener entre 8 y 72 caracteres")
            String password,

            @Pattern(regexp = Validaciones.CELULAR, message = Validaciones.CELULAR_MENSAJE)
            String telefono) {
    }

    public record LoginRequest(
            @NotBlank(message = "El correo es obligatorio") String email,
            @NotBlank(message = "La contraseña es obligatoria") String password) {
    }

    public record AuthResponse(String token, UsuarioResponse usuario) {
    }

    /** "credential" (ID token) que entrega Google al iniciar sesión. */
    public record GoogleRequest(@NotBlank(message = "Falta el token de Google") String idToken) {
    }
}
