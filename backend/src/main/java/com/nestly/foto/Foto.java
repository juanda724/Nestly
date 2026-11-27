package com.nestly.foto;

import java.time.Instant;

import com.nestly.publicacion.Publicacion;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "foto")
public class Foto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "publicacion_id", nullable = false)
    private Publicacion publicacion;

    /** Nombre del archivo guardado (UUID + extensión). */
    @Column(nullable = false, unique = true, length = 80)
    private String archivo;

    @Column(nullable = false)
    private Integer orden;

    @Column(name = "creado_en", nullable = false)
    private Instant creadoEn;

    protected Foto() {
    }

    public Foto(Publicacion publicacion, String archivo, int orden) {
        this.publicacion = publicacion;
        this.archivo = archivo;
        this.orden = orden;
    }

    @PrePersist
    void alCrear() {
        creadoEn = Instant.now();
    }

    public Long getId() { return id; }

    public Publicacion getPublicacion() { return publicacion; }

    public String getArchivo() { return archivo; }

    public Integer getOrden() { return orden; }

    /** Ruta pública de la foto; el cliente le antepone la URL base de la API. */
    public String getUrl() {
        return "/api/fotos/" + archivo;
    }
}
