package com.nestly.publicacion;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import com.nestly.publicacion.Publicacion.TipoInmueble;
import com.nestly.publicacion.Publicacion.TipoOperacion;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PublicacionRepository extends JpaRepository<Publicacion, Long> {

    /** Publicaciones vigentes (no vencidas), las más recientes primero. */
    @EntityGraph(attributePaths = "fotos")
    List<Publicacion> findByVenceEnAfterOrderByCreadoEnDesc(Instant ahora);

    @EntityGraph(attributePaths = "fotos")
    List<Publicacion> findByTipoOperacionAndVenceEnAfterOrderByCreadoEnDesc(TipoOperacion tipoOperacion, Instant ahora);

    /** Casas y apartamentos en arriendo, sin las habitaciones. */
    @EntityGraph(attributePaths = "fotos")
    List<Publicacion> findByTipoOperacionAndTipoInmuebleNotAndVenceEnAfterOrderByCreadoEnDesc(
            TipoOperacion tipoOperacion, TipoInmueble excluido, Instant ahora);

    @EntityGraph(attributePaths = "fotos")
    List<Publicacion> findByTipoInmuebleAndVenceEnAfterOrderByCreadoEnDesc(TipoInmueble tipoInmueble, Instant ahora);

    @EntityGraph(attributePaths = "fotos")
    List<Publicacion> findByPropietarioIdOrderByCreadoEnDesc(Long propietarioId);

    @EntityGraph(attributePaths = "fotos")
    Optional<Publicacion> findConFotosById(Long id);

    /** Vigentes que vencen antes de {@code limite} y cuyo vencimiento actual aún no se avisó. */
    @Query("""
            select p from Publicacion p join fetch p.propietario
            where p.venceEn > :ahora and p.venceEn <= :limite
              and (p.avisoVencimientoPara is null or p.avisoVencimientoPara <> p.venceEn)
            order by p.venceEn""")
    List<Publicacion> pendientesDeAviso(@Param("ahora") Instant ahora, @Param("limite") Instant limite);
}
