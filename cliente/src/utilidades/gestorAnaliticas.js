const CLAVE_CONSENTIMIENTO_COOKIES = 'consentimiento_cookies_auditoria';

let analiticasInicializadas = false;

/**
 * Lee la preferencia de cookies guardada en localStorage.
 * Devuelve 'solo_esenciales', 'todas' o null si el visitante aún no ha elegido.
 */
export const obtenerConsentimientoCookies = () => {
  try {
    const valor = window.localStorage.getItem(CLAVE_CONSENTIMIENTO_COOKIES);
    if (valor === 'solo_esenciales' || valor === 'todas') {
      return valor;
    }
    return null;
  } catch {
    return null;
  }
};

/**
 * Verifica si el usuario otorgó permiso explícito para analíticas opcionales.
 * Por defecto permanece desactivado (false) cuando se elige "Solo esenciales" o no hay elección.
 */
export const analiticasPermitidas = () => obtenerConsentimientoCookies() === 'todas';

/**
 * Inicializa scripts de analíticas externos únicamente si existe consentimiento explícito ('todas').
 * Si el usuario eligió 'solo_esenciales' o aún no decidió, no carga ni ejecuta seguimiento alguno.
 */
export const inicializarAnaliticasSiAplica = () => {
  if (!analiticasPermitidas()) {
    analiticasInicializadas = false;
    return false;
  }

  if (analiticasInicializadas) {
    return true;
  }

  // Punto controlado de extensión: solo aquí podrían cargarse analíticas externas con permiso previo.
  analiticasInicializadas = true;
  return true;
};

/**
 * Guarda la decisión de consentimiento del usuario y sincroniza el estado de analíticas.
 *
 * @param {'solo_esenciales' | 'todas'} preferencia
 */
export const guardarConsentimientoCookies = (preferencia) => {
  const valorSeguro = preferencia === 'todas' ? 'todas' : 'solo_esenciales';

  try {
    window.localStorage.setItem(CLAVE_CONSENTIMIENTO_COOKIES, valorSeguro);
  } catch {
    // Silencioso si el navegador bloquea localStorage
  }

  if (valorSeguro === 'todas') {
    inicializarAnaliticasSiAplica();
  } else {
    analiticasInicializadas = false;
  }

  return valorSeguro;
};
