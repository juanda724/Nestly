package com.nestly.publicacion;

import java.util.List;
import java.util.Optional;

import com.nestly.publicacion.Publicacion.TipoOperacion;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PublicacionRepository extends JpaRepository<Publicacion, Long> {

    @EntityGraph(attributePaths = "fotos")
    List<Publicacion> findAllByOrderByCreadoEnDesc();

    @EntityGraph(attributePaths = "fotos")
    List<Publicacion> findByTipoOperacionOrderByCreadoEnDesc(TipoOperacion tipoOperacion);

    @EntityGraph(attributePaths = "fotos")
    List<Publicacion> findByPropietarioIdOrderByCreadoEnDesc(Long propietarioId);

    @EntityGraph(attributePaths = "fotos")
    Optional<Publicacion> findConFotosById(Long id);
}
