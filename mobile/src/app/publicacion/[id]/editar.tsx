import { router, useLocalSearchParams } from 'expo-router';

import { FormularioPublicacion } from '@/components/formulario-publicacion';
import { RequiereSesion } from '@/components/requiere-sesion';
import { useSesion } from '@/lib/sesion';

export default function PantallaEditar() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { autenticado } = useSesion();

  if (!autenticado) {
    return <RequiereSesion titulo="Editar publicación" mensaje="Ingresa para editar tus publicaciones." />;
  }

  return <FormularioPublicacion idEdicion={Number(id)} onGuardado={() => router.back()} />;
}
