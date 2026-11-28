package com.nestly.usuario;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "usuario")
public class Usuario {

    public enum Rol { USUARIO, ADMIN }

    public enum Proveedor { LOCAL, GOOGLE }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String nombre;

    @Column(nullable = false, unique = true, length = 160)
    private String email;

    @Column(name = "password_hash", length = 100)
    private String passwordHash;

    @Column(length = 15)
    private String telefono;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Rol rol = Rol.USUARIO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Proveedor proveedor = Proveedor.LOCAL;

    /** Identificador de la cuenta de Google ("sub" del token), si el usuario la vinculó. */
    @Column(name = "google_id", unique = true, length = 64)
    private String googleId;

    @Column(name = "creado_en", nullable = false)
    private Instant creadoEn;

    protected Usuario() {
    }

    public Usuario(String nombre, String email, String passwordHash, String telefono) {
        this.nombre = nombre;
        this.email = email;
        this.passwordHash = passwordHash;
        this.telefono = telefono;
    }

    /** Cuenta creada al ingresar por primera vez con Google (sin contraseña). */
    public static Usuario desdeGoogle(String nombre, String email, String googleId) {
        Usuario usuario = new Usuario(nombre, email, null, null);
        usuario.proveedor = Proveedor.GOOGLE;
        usuario.googleId = googleId;
        return usuario;
    }

    /** Vincula una cuenta existente con Google; desde entonces puede ingresar de las dos formas. */
    public void vincularGoogle(String googleId) {
        this.googleId = googleId;
    }

    public String getGoogleId() { return googleId; }

    @PrePersist
    void alCrear() {
        creadoEn = Instant.now();
    }

    public Long getId() { return id; }

    public String getNombre() { return nombre; }

    public void setNombre(String nombre) { this.nombre = nombre; }

    public String getEmail() { return email; }

    public String getPasswordHash() { return passwordHash; }

    public String getTelefono() { return telefono; }

    public void setTelefono(String telefono) { this.telefono = telefono; }

    public Rol getRol() { return rol; }

    public void setRol(Rol rol) { this.rol = rol; }

    public Proveedor getProveedor() { return proveedor; }

    public Instant getCreadoEn() { return creadoEn; }
}
