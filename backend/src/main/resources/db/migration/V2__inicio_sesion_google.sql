-- Vinculación de cuentas con Google

ALTER TABLE usuario ADD COLUMN google_id VARCHAR(64);

CREATE UNIQUE INDEX ux_usuario_google_id ON usuario (google_id);
