package com.nestly.publicacion;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import com.nestly.publicacion.Publicacion.TipoOperacion;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PublicacionRepository extends JpaRepository<Publicacion, Long> {

    /** Publicaciones vigentes (no vencidas), las más recientes primero. */
    @EntityGraph(attributePaths = "fotos")
    List<Publicacion> findByVenceEnAfterOrderByCreadoEnDesc(Instant ahora);

    @EntityGraph(attributePaths = "fotos")
    List<Publicacion> findByTipoOperacionAndVenceEnAfterOrderByCreadoEnDesc(TipoOperacion tipoOperacion, Instant ahora);

    @EntityGraph(attributePaths = "fotos")
    List<Publicacion> findByPropietarioIdOrderByCreadoEnDesc(Long propietarioId);

    @EntityGraph(attributePaths = "fotos")
    Optional<Publicacion> findConFotosById(Long id);
}
