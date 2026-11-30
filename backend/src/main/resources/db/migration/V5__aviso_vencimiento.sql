-- Registro del aviso por correo antes del vencimiento.
-- Guarda la fecha de vencimiento que se avisó: si la publicación se renueva, cambia vence_en
-- y la publicación vuelve a quedar pendiente de aviso para el nuevo vencimiento.

ALTER TABLE publicacion ADD COLUMN aviso_vencimiento_para TIMESTAMP WITH TIME ZONE;
