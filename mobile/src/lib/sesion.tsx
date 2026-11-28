import { router } from 'expo-router';
import { ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { almacenamiento } from './almacenamiento';
import { api, configurarSesionApi } from './api';
import { AuthResponse, RegistroRequest, Usuario } from './modelos';

const CLAVE_TOKEN = 'nestly.token';
const CLAVE_USUARIO = 'nestly.usuario';

interface Sesion {
  usuario: Usuario | null;
  autenticado: boolean;
  /** true mientras se lee la sesión guardada al abrir la app. */
  iniciando: boolean;
  ingresar(email: string, password: string): Promise<void>;
  registrar(datos: RegistroRequest): Promise<void>;
  actualizarUsuario(usuario: Usuario): Promise<void>;
  cerrarSesion(): Promise<void>;
  /** Dueño de la publicación o administrador. */
  puedeModificar(propietarioId: number): boolean;
}

const ContextoSesion = createContext<Sesion | null>(null);

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [iniciando, setIniciando] = useState(true);

  const cerrarSesion = useCallback(async () => {
    setToken(null);
    setUsuario(null);
    await Promise.all([almacenamiento.borrar(CLAVE_TOKEN), almacenamiento.borrar(CLAVE_USUARIO)]);
  }, []);

  // Recupera la sesión guardada
  useEffect(() => {
    (async () => {
      const [t, u] = await Promise.all([
        almacenamiento.leer(CLAVE_TOKEN),
        almacenamiento.leer(CLAVE_USUARIO),
      ]);
      if (t && u && !tokenVencido(t)) {
        setToken(t);
        setUsuario(JSON.parse(u) as Usuario);
      } else if (t || u) {
        await cerrarSesion();
      }
      setIniciando(false);
    })();
  }, [cerrarSesion]);

  // Mantiene el token en el cliente de la API; si la API lo rechaza, la sesión venció
  useEffect(() => {
    configurarSesionApi(token, () => {
      cerrarSesion();
      router.push({ pathname: '/ingresar', params: { expirada: '1' } });
    });
  }, [token, cerrarSesion]);

  const guardar = useCallback(async (r: AuthResponse) => {
    configurarSesionApi(r.token, null);
    setToken(r.token);
    setUsuario(r.usuario);
    await Promise.all([
      almacenamiento.guardar(CLAVE_TOKEN, r.token),
      almacenamiento.guardar(CLAVE_USUARIO, JSON.stringify(r.usuario)),
    ]);
  }, []);

  const valor = useMemo<Sesion>(
    () => ({
      usuario,
      autenticado: token !== null,
      iniciando,
      ingresar: async (email, password) => guardar(await api.ingresar(email, password)),
      registrar: async (datos) => guardar(await api.registrar(datos)),
      actualizarUsuario: async (u) => {
        setUsuario(u);
        await almacenamiento.guardar(CLAVE_USUARIO, JSON.stringify(u));
      },
      cerrarSesion,
      puedeModificar: (propietarioId) =>
        usuario !== null && (usuario.id === propietarioId || usuario.rol === 'ADMIN'),
    }),
    [usuario, token, iniciando, guardar, cerrarSesion],
  );

  return <ContextoSesion.Provider value={valor}>{children}</ContextoSesion.Provider>;
}

export function useSesion(): Sesion {
  const sesion = useContext(ContextoSesion);
  if (!sesion) {
    throw new Error('useSesion debe usarse dentro de ProveedorSesion');
  }
  return sesion;
}

/** Lee la fecha de vencimiento ("exp") del token sin validarlo; la validación real la hace la API. */
function tokenVencido(token: string): boolean {
  try {
    const carga = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(carga)) as { exp?: number };
    return exp !== undefined && exp * 1000 < Date.now();
  } catch {
    return true;
  }
}
