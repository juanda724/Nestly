-- Locales, oficinas y lotes como nuevos tipos de inmueble (en arriendo o en venta).
-- tipo_inmueble ya admite los valores nuevos (LOCAL | OFICINA | LOTE). Los datos propios
-- de cada tipo solo se llenan cuando aplican; la columna amoblada se usa también en oficinas.

ALTER TABLE publicacion ADD COLUMN ubicacion_local VARCHAR(20);        -- CENTRO_COMERCIAL | CALLE (locales)
ALTER TABLE publicacion ADD COLUMN parqueaderos INTEGER;               -- locales y oficinas
ALTER TABLE publicacion ADD COLUMN divisiones INTEGER;                 -- oficinas o divisiones internas (oficinas)
ALTER TABLE publicacion ADD COLUMN uso_suelo VARCHAR(20);              -- RESIDENCIAL | COMERCIAL | MIXTO (lotes)
ALTER TABLE publicacion ADD COLUMN topografia VARCHAR(20);             -- PLANO | INCLINADO (lotes)
ALTER TABLE publicacion ADD COLUMN servicios_disponibles BOOLEAN;      -- agua, luz y alcantarillado (lotes)
ALTER TABLE publicacion ADD COLUMN frente_metros DOUBLE PRECISION;     -- lotes
ALTER TABLE publicacion ADD COLUMN fondo_metros DOUBLE PRECISION;      -- lotes
