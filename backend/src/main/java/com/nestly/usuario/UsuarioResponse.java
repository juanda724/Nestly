package com.nestly.usuario;

public record UsuarioResponse(Long id, String nombre, String email, String telefono, String rol) {

    public static UsuarioResponse de(Usuario u) {
        return new UsuarioResponse(u.getId(), u.getNombre(), u.getEmail(), u.getTelefono(), u.getRol().name());
    }
}
