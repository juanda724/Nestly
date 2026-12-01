-- Habitaciones como tercera categoría del mapa (solo en arriendo).
-- En una habitación no aplican el número de habitaciones ni de baños del inmueble completo,
-- por eso esas columnas dejan de ser obligatorias. Los datos propios de la habitación
-- solo se llenan cuando tipo_inmueble = 'HABITACION'.

ALTER TABLE publicacion ALTER COLUMN habitaciones DROP NOT NULL;
ALTER TABLE publicacion ALTER COLUMN banos DROP NOT NULL;

ALTER TABLE publicacion ADD COLUMN bano_privado BOOLEAN;             -- privado o compartido
ALTER TABLE publicacion ADD COLUMN amoblada BOOLEAN;
ALTER TABLE publicacion ADD COLUMN internet_incluido BOOLEAN;
ALTER TABLE publicacion ADD COLUMN alimentacion_incluida BOOLEAN;
ALTER TABLE publicacion ADD COLUMN habitaciones_disponibles INTEGER;  -- habitaciones iguales que se arriendan
ALTER TABLE publicacion ADD COLUMN quien_vive VARCHAR(20);            -- PROPIETARIO | FAMILIA | ESTUDIANTES | TRABAJADORES | MIXTO

CREATE INDEX idx_publicacion_tipo_inmueble ON publicacion (tipo_inmueble);
