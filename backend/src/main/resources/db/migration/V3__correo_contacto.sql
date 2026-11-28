-- Correo electrónico de contacto opcional en cada publicación

ALTER TABLE publicacion ADD COLUMN contacto_email VARCHAR(160);
