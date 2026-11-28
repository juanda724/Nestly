import { router } from 'expo-router';

import { FormularioPublicacion } from '@/components/formulario-publicacion';
import { RequiereSesion } from '@/components/requiere-sesion';
import { useSesion } from '@/lib/sesion';

export default function PantallaPublicar() {
  const { autenticado } = useSesion();

  if (!autenticado) {
    return (
      <RequiereSesion
        titulo="Publica tu inmueble"
        mensaje="Para publicar una casa o apartamento necesitas una cuenta. Crearla es gratis."
      />
    );
  }

  return (
    <FormularioPublicacion
      // Se reemplaza el formulario por el detalle: al volver se llega al mapa
      onGuardado={(id) => router.replace({ pathname: '/publicacion/[id]', params: { id: String(id) } })}
    />
  );
}
