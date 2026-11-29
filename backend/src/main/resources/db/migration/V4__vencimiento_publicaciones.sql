-- Vencimiento de las publicaciones. Las existentes quedan vigentes 60 días desde hoy,
-- para que ninguna se oculte de golpe al aplicar esta migración.

ALTER TABLE publicacion ADD COLUMN vence_en TIMESTAMP WITH TIME ZONE;

UPDATE publicacion SET vence_en = CURRENT_TIMESTAMP + INTERVAL '60' DAY;

ALTER TABLE publicacion ALTER COLUMN vence_en SET NOT NULL;

CREATE INDEX idx_publicacion_vence_en ON publicacion (vence_en);
