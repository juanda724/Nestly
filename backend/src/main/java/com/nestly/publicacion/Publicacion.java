package com.nestly.publicacion;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import com.nestly.foto.Foto;
import com.nestly.usuario.Usuario;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "publicacion")
public class Publicacion {

    public enum TipoOperacion { ARRIENDO, VENTA }

    /** Opciones del filtro del mapa por tipo de inmueble; vivienda reúne casas, apartamentos, apartaestudios y habitaciones. */
    public enum GrupoInmueble { VIVIENDA, LOCAL, OFICINA, LOTE }

    public enum TipoInmueble {
        CASA(GrupoInmueble.VIVIENDA),
        APARTAMENTO(GrupoInmueble.VIVIENDA),
        APARTAESTUDIO(GrupoInmueble.VIVIENDA),
        HABITACION(GrupoInmueble.VIVIENDA),
        LOCAL(GrupoInmueble.LOCAL),
        OFICINA(GrupoInmueble.OFICINA),
        LOTE(GrupoInmueble.LOTE);

        private final GrupoInmueble grupo;

        TipoInmueble(GrupoInmueble grupo) {
            this.grupo = grupo;
        }

        public GrupoInmueble grupo() { return grupo; }

        /** Casa, apartamento o apartaestudio: se describen con habitaciones y baños. */
        public boolean esViviendaCompleta() { return grupo == GrupoInmueble.VIVIENDA && this != HABITACION; }
    }

    /** Quién vive en el inmueble donde se arrienda la habitación. */
    public enum QuienVive { PROPIETARIO, FAMILIA, ESTUDIANTES, TRABAJADORES, MIXTO }

    /**
     * Categoría con la que se pinta y se filtra el mapa. Las habitaciones son siempre de arriendo,
     * pero se muestran aparte de los demás inmuebles en arriendo.
     */
    public enum Categoria {
        ARRIENDO, VENTA, HABITACION;

        public static Categoria de(TipoOperacion operacion, TipoInmueble inmueble) {
            if (inmueble == TipoInmueble.HABITACION) {
                return HABITACION;
            }
            return operacion == TipoOperacion.VENTA ? VENTA : ARRIENDO;
        }
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "propietario_id", nullable = false)
    private Usuario propietario;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_operacion", nullable = false, length = 20)
    private TipoOperacion tipoOperacion;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_inmueble", nullable = false, length = 20)
    private TipoInmueble tipoInmueble;

    @Column(nullable = false)
    private Long precio;

    @Column(name = "contacto_nombre", nullable = false, length = 120)
    private String contactoNombre;

    @Column(name = "contacto_telefono", nullable = false, length = 15)
    private String contactoTelefono;

    /** Opcional: solo se muestra si el propietario decide compartirlo. */
    @Column(name = "contacto_email", length = 160)
    private String contactoEmail;

    @Column(nullable = false, length = 120)
    private String barrio;

    @Column(nullable = false, length = 200)
    private String direccion;

    @Column(name = "nombre_conjunto", length = 120)
    private String nombreConjunto;

    private Integer piso;

    /** Habitaciones de una casa, apartamento o apartaestudio (vacío en los demás tipos). */
    private Integer habitaciones;

    /** Baños de una casa, apartamento, apartaestudio, local u oficina (vacío en habitaciones y lotes). */
    private Integer banos;

    @Column(name = "metros_cuadrados")
    private Integer metrosCuadrados;

    @Column(name = "servicios_incluidos")
    private Boolean serviciosIncluidos;

    @Column(length = 2000)
    private String descripcion;

    // ---- Solo para habitaciones ----

    @Column(name = "bano_privado")
    private Boolean banoPrivado;

    /** Solo en habitaciones. */
    private Boolean amoblada;

    @Column(name = "internet_incluido")
    private Boolean internetIncluido;

    @Column(name = "alimentacion_incluida")
    private Boolean alimentacionIncluida;

    @Column(name = "habitaciones_disponibles")
    private Integer habitacionesDisponibles;

    @Enumerated(EnumType.STRING)
    @Column(name = "quien_vive", length = 20)
    private QuienVive quienVive;

    // ---- Locales y oficinas ----

    private Integer parqueaderos;

    /** Oficinas o divisiones internas de una oficina. */
    private Integer divisiones;

    // ---- Solo para lotes ----

    @Column(name = "frente_metros")
    private Double frenteMetros;

    @Column(name = "fondo_metros")
    private Double fondoMetros;

    @Column(nullable = false)
    private Double latitud;

    @Column(nullable = false)
    private Double longitud;

    @OneToMany(mappedBy = "publicacion", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("orden ASC")
    private List<Foto> fotos = new ArrayList<>();

    @Column(name = "creado_en", nullable = false)
    private Instant creadoEn;

    @Column(name = "actualizado_en", nullable = false)
    private Instant actualizadoEn;

    /** Desde este momento la publicación deja de mostrarse en el mapa hasta que el dueño la renueve. */
    @Column(name = "vence_en", nullable = false)
    private Instant venceEn;

    /** Vencimiento para el que ya se envió el aviso por correo (null si nunca se avisó). */
    @Column(name = "aviso_vencimiento_para")
    private Instant avisoVencimientoPara;

    protected Publicacion() {
    }

    public Publicacion(Usuario propietario) {
        this.propietario = propietario;
    }

    @PrePersist
    void alCrear() {
        if (creadoEn == null) {
            creadoEn = Instant.now();
        }
        actualizadoEn = Instant.now();
    }

    @PreUpdate
    void alActualizar() {
        actualizadoEn = Instant.now();
    }

    public Long getId() { return id; }

    public Usuario getPropietario() { return propietario; }

    public TipoOperacion getTipoOperacion() { return tipoOperacion; }

    public void setTipoOperacion(TipoOperacion tipoOperacion) { this.tipoOperacion = tipoOperacion; }

    public TipoInmueble getTipoInmueble() { return tipoInmueble; }

    public void setTipoInmueble(TipoInmueble tipoInmueble) { this.tipoInmueble = tipoInmueble; }

    public Long getPrecio() { return precio; }

    public void setPrecio(Long precio) { this.precio = precio; }

    public String getContactoNombre() { return contactoNombre; }

    public void setContactoNombre(String contactoNombre) { this.contactoNombre = contactoNombre; }

    public String getContactoTelefono() { return contactoTelefono; }

    public void setContactoTelefono(String contactoTelefono) { this.contactoTelefono = contactoTelefono; }

    public String getContactoEmail() { return contactoEmail; }

    public void setContactoEmail(String contactoEmail) { this.contactoEmail = contactoEmail; }

    public String getBarrio() { return barrio; }

    public void setBarrio(String barrio) { this.barrio = barrio; }

    public String getDireccion() { return direccion; }

    public void setDireccion(String direccion) { this.direccion = direccion; }

    public String getNombreConjunto() { return nombreConjunto; }

    public void setNombreConjunto(String nombreConjunto) { this.nombreConjunto = nombreConjunto; }

    public Integer getPiso() { return piso; }

    public void setPiso(Integer piso) { this.piso = piso; }

    public Integer getHabitaciones() { return habitaciones; }

    public void setHabitaciones(Integer habitaciones) { this.habitaciones = habitaciones; }

    public Integer getBanos() { return banos; }

    public void setBanos(Integer banos) { this.banos = banos; }

    public Integer getMetrosCuadrados() { return metrosCuadrados; }

    public void setMetrosCuadrados(Integer metrosCuadrados) { this.metrosCuadrados = metrosCuadrados; }

    public Boolean getServiciosIncluidos() { return serviciosIncluidos; }

    public void setServiciosIncluidos(Boolean serviciosIncluidos) { this.serviciosIncluidos = serviciosIncluidos; }

    public String getDescripcion() { return descripcion; }

    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }

    public Boolean getBanoPrivado() { return banoPrivado; }

    public void setBanoPrivado(Boolean banoPrivado) { this.banoPrivado = banoPrivado; }

    public Boolean getAmoblada() { return amoblada; }

    public void setAmoblada(Boolean amoblada) { this.amoblada = amoblada; }

    public Boolean getInternetIncluido() { return internetIncluido; }

    public void setInternetIncluido(Boolean internetIncluido) { this.internetIncluido = internetIncluido; }

    public Boolean getAlimentacionIncluida() { return alimentacionIncluida; }

    public void setAlimentacionIncluida(Boolean alimentacionIncluida) { this.alimentacionIncluida = alimentacionIncluida; }

    public Integer getHabitacionesDisponibles() { return habitacionesDisponibles; }

    public void setHabitacionesDisponibles(Integer habitacionesDisponibles) {
        this.habitacionesDisponibles = habitacionesDisponibles;
    }

    public QuienVive getQuienVive() { return quienVive; }

    public void setQuienVive(QuienVive quienVive) { this.quienVive = quienVive; }

    public Integer getParqueaderos() { return parqueaderos; }

    public void setParqueaderos(Integer parqueaderos) { this.parqueaderos = parqueaderos; }

    public Integer getDivisiones() { return divisiones; }

    public void setDivisiones(Integer divisiones) { this.divisiones = divisiones; }

    public Double getFrenteMetros() { return frenteMetros; }

    public void setFrenteMetros(Double frenteMetros) { this.frenteMetros = frenteMetros; }

    public Double getFondoMetros() { return fondoMetros; }

    public void setFondoMetros(Double fondoMetros) { this.fondoMetros = fondoMetros; }

    public boolean esHabitacion() { return tipoInmueble == TipoInmueble.HABITACION; }

    public Categoria getCategoria() { return Categoria.de(tipoOperacion, tipoInmueble); }

    public Double getLatitud() { return latitud; }

    public void setLatitud(Double latitud) { this.latitud = latitud; }

    public Double getLongitud() { return longitud; }

    public void setLongitud(Double longitud) { this.longitud = longitud; }

    public List<Foto> getFotos() { return fotos; }

    /** Fecha de publicación: no cambia al editar ni al renovar. */
    public Instant getCreadoEn() { return creadoEn; }

    /** Solo para los datos de ejemplo; en uso normal la fecha la pone alCrear(). */
    public void publicadaEl(Instant fecha) { this.creadoEn = fecha; }

    public Instant getActualizadoEn() { return actualizadoEn; }

    public Instant getVenceEn() { return venceEn; }

    /** Deja la publicación vigente hasta la fecha indicada (al crearla o al renovarla). */
    public void vigenteHasta(Instant fecha) { this.venceEn = fecha; }

    public boolean vencida(Instant ahora) { return !venceEn.isAfter(ahora); }

    /** Marca que el dueño ya fue avisado del vencimiento actual. */
    public void marcarAvisoVencimiento() { this.avisoVencimientoPara = venceEn; }

    public Instant getAvisoVencimientoPara() { return avisoVencimientoPara; }
}
