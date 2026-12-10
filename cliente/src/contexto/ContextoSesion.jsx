import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  establecerTokenAutorizacion,
  obtenerPerfilEmpresa,
  registrarManejadorSesionExpirada
} from '../servicios/apiPagos.js';

const CLAVE_TOKEN_ALMACEN = 'auditoria_binance_token';
const CLAVE_EMPRESA_ALMACEN = 'auditoria_binance_empresa';

const ContextoSesion = createContext(null);

const leerEmpresaGuardada = () => {
  try {
    const texto = window.localStorage.getItem(CLAVE_EMPRESA_ALMACEN);
    return texto ? JSON.parse(texto) : null;
  } catch {
    return null;
  }
};

export function ProveedorSesion({ children }) {
  const [token, setToken] = useState(() => window.localStorage.getItem(CLAVE_TOKEN_ALMACEN) || '');
  const [empresa, setEmpresa] = useState(() => leerEmpresaGuardada());
  const [verificandoSesion, setVerificandoSesion] = useState(() =>
    Boolean(window.localStorage.getItem(CLAVE_TOKEN_ALMACEN))
  );

  const cerrarSesion = useCallback(() => {
    window.localStorage.removeItem(CLAVE_TOKEN_ALMACEN);
    window.localStorage.removeItem(CLAVE_EMPRESA_ALMACEN);
    establecerTokenAutorizacion('');
    setToken('');
    setEmpresa(null);
  }, []);

  const guardarSesion = useCallback((nuevoToken, nuevaEmpresa) => {
    window.localStorage.setItem(CLAVE_TOKEN_ALMACEN, nuevoToken);
    window.localStorage.setItem(CLAVE_EMPRESA_ALMACEN, JSON.stringify(nuevaEmpresa));
    establecerTokenAutorizacion(nuevoToken);
    setToken(nuevoToken);
    setEmpresa(nuevaEmpresa);
  }, []);

  const actualizarEmpresa = useCallback((empresaActualizada) => {
    window.localStorage.setItem(CLAVE_EMPRESA_ALMACEN, JSON.stringify(empresaActualizada));
    setEmpresa(empresaActualizada);
  }, []);

  // Sincroniza el interceptor 401 con el cierre de sesión automático
  useEffect(() => {
    registrarManejadorSesionExpirada(cerrarSesion);
    return () => registrarManejadorSesionExpirada(null);
  }, [cerrarSesion]);

  // Refresca el perfil desde MongoDB al cargar si existe token guardado
  useEffect(() => {
    if (!token) {
      setVerificandoSesion(false);
      return undefined;
    }

    establecerTokenAutorizacion(token);
    let montado = true;

    const sincronizarPerfil = async () => {
      try {
        const respuesta = await obtenerPerfilEmpresa();
        if (montado && respuesta?.empresa) {
          actualizarEmpresa(respuesta.empresa);
        }
      } catch (error) {
        if (montado && error?.response?.status === 401) {
          cerrarSesion();
        }
      } finally {
        if (montado) {
          setVerificandoSesion(false);
        }
      }
    };

    sincronizarPerfil();
    return () => {
      montado = false;
    };
  }, [token, actualizarEmpresa, cerrarSesion]);

  const valorContexto = {
    token,
    empresa,
    estaAutenticado: Boolean(token && empresa),
    verificandoSesion,
    guardarSesion,
    actualizarEmpresa,
    cerrarSesion
  };

  return (
    <ContextoSesion.Provider value={valorContexto}>
      {children}
    </ContextoSesion.Provider>
  );
}

export const usarSesion = () => {
  const contexto = useContext(ContextoSesion);
  if (!contexto) {
    throw new Error('usarSesion debe utilizarse dentro de ProveedorSesion');
  }
  return contexto;
};
