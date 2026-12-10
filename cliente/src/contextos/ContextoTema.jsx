import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const CLAVE_TEMA_ALMACEN = 'tema_auditoria_binance';

const ContextoTema = createContext(null);

const leerTemaInicial = () => {
  try {
    const guardado = window.localStorage.getItem(CLAVE_TEMA_ALMACEN);
    if (guardado === 'claro' || guardado === 'oscuro') {
      return guardado;
    }
    return 'oscuro';
  } catch {
    return 'oscuro';
  }
};

export function ProveedorTema({ children }) {
  const [tema, setTema] = useState(leerTemaInicial);
  const esOscuro = tema === 'oscuro';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', esOscuro);
    try {
      window.localStorage.setItem(CLAVE_TEMA_ALMACEN, tema);
    } catch {
      // Silencioso si el navegador restringe el acceso a localStorage
    }
  }, [tema, esOscuro]);

  const alternarTema = useCallback(() => {
    setTema((temaActual) => (temaActual === 'oscuro' ? 'claro' : 'oscuro'));
  }, []);

  return (
    <ContextoTema.Provider value={{ tema, esOscuro, alternarTema }}>
      {children}
    </ContextoTema.Provider>
  );
}

export const usarTema = () => {
  const contexto = useContext(ContextoTema);
  if (!contexto) {
    throw new Error('usarTema debe utilizarse dentro de ProveedorTema');
  }
  return contexto;
};
