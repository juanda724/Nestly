-- La ubicación del local (centro comercial o a la calle), si la oficina se entrega amoblada y el uso de suelo,
-- la topografía y los servicios del lote dejan de ser campos del formulario: el propietario los escribe en la
-- descripción si quiere. La columna amoblada se conserva porque la usan las habitaciones.

UPDATE publicacion SET amoblada = NULL WHERE tipo_inmueble = 'OFICINA';

ALTER TABLE publicacion DROP COLUMN ubicacion_local;
ALTER TABLE publicacion DROP COLUMN uso_suelo;
ALTER TABLE publicacion DROP COLUMN topografia;
ALTER TABLE publicacion DROP COLUMN servicios_disponibles;
