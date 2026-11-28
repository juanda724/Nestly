import { router } from 'expo-router';
import { useState } from 'react';

import { FormularioPublicacion } from '@/components/formulario-publicacion';
import { RequiereSesion } from '@/components/requiere-sesion';
import { useSesion } from '@/lib/sesion';

export default function PantallaPublicar() {
  const { autenticado } = useSesion();
  // Cambiar la clave reinicia el formulario después de publicar
  const [clave, setClave] = useState(0);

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
      key={clave}
      onGuardado={(id) => {
        setClave((c) => c + 1);
        router.push({ pathname: '/publicacion/[id]', params: { id: String(id) } });
      }}
    />
  );
}
