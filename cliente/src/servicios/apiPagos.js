import axios from 'axios';

const CLAVE_TOKEN_ALMACEN = 'auditoria_binance_token';
const URL_SERVIDOR = (import.meta.env.VITE_URL_SERVIDOR || '').replace(/\/+$/, '');

const clienteHttp = axios.create({
  baseURL: `${URL_SERVIDOR}/api`,
  timeout: 45000
});

// Inicializa la cabecera Authorization si ya existe un token guardado en localStorage
const tokenInicial =
  typeof window !== 'undefined' ? window.localStorage.getItem(CLAVE_TOKEN_ALMACEN) : null;

if (tokenInicial) {
  clienteHttp.defaults.headers.common.Authorization = `Bearer ${tokenInicial}`;
}

let manejadorSesionExpirada = null;

/**
 * Configura o elimina el token JWT en las cabeceras por defecto de Axios.
 */
export const establecerTokenAutorizacion = (token) => {
  if (token) {
    clienteHttp.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete clienteHttp.defaults.headers.common.Authorization;
  }
};

/**
 * Registra un callback global para cerrar sesión automáticamente si el backend responde HTTP 401
 * en rutas protegidas.
 */
export const registrarManejadorSesionExpirada = (funcionCallback) => {
  manejadorSesionExpirada = funcionCallback;
};

clienteHttp.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    const estado = error?.response?.status;
    const urlSolicitud = error?.config?.url || '';
    const esRutaPublicaAuth =
      urlSolicitud.includes('/autenticacion/iniciar-sesion') ||
      urlSolicitud.includes('/autenticacion/registrar');

    if (estado === 401 && !esRutaPublicaAuth && manejadorSesionExpirada) {
      manejadorSesionExpirada();
    }

    return Promise.reject(error);
  }
);

// ============================================================================
// AUTENTICACIÓN Y CONFIGURACIÓN DE EMPRESA
// ============================================================================

export const registrarEmpresa = async ({ nombreEmpresa, correo, contrasena }) => {
  const respuesta = await clienteHttp.post('/autenticacion/registrar', {
    nombreEmpresa,
    correo,
    contrasena
  });
  return respuesta.data;
};

export const iniciarSesionEmpresa = async ({ correo, contrasena }) => {
  const respuesta = await clienteHttp.post('/autenticacion/iniciar-sesion', {
    correo,
    contrasena
  });
  return respuesta.data;
};

export const obtenerPerfilEmpresa = async () => {
  const respuesta = await clienteHttp.get('/autenticacion/perfil');
  return respuesta.data;
};

export const guardarClavesApiEmpresa = async ({
  claveApiBinance,
  secretoApiBinance,
  claveApiGemini,
  eliminarGeminiPersonalizado = false
}) => {
  const respuesta = await clienteHttp.put('/autenticacion/claves-api', {
    claveApiBinance,
    secretoApiBinance,
    claveApiGemini,
    eliminarGeminiPersonalizado
  });
  return respuesta.data;
};

// ============================================================================
// AUDITORÍA E HISTORIAL DE PAGOS (AISLADOS POR EMPRESA)
// ============================================================================

/**
 * Envía un comprobante (imagen) o un ID manual al backend para ejecutar la auditoría.
 */
export const verificarPago = async ({ archivoComprobante, idManual }) => {
  const formulario = new FormData();

  if (archivoComprobante) {
    formulario.append('comprobante', archivoComprobante);
  }
  if (idManual && idManual.trim()) {
    formulario.append('idManual', idManual.trim());
  }

  try {
    const respuesta = await clienteHttp.post('/pagos/verificar', formulario, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });

    return {
      codigoEstado: respuesta.status,
      datos: respuesta.data
    };
  } catch (error) {
    if (error.response) {
      return {
        codigoEstado: error.response.status,
        datos: error.response.data
      };
    }

    return {
      codigoEstado: 0,
      datos: {
        exito: false,
        etapa: 'LECTURA_IA',
        mensaje:
          'No se pudo conectar con el servidor backend. Verifica que el servidor esté en ejecución.'
      }
    };
  }
};

/**
 * Recupera el historial de pagos auditados de la empresa en sesión.
 */
export const obtenerHistorialPagos = async (filtros = {}) => {
  const parametros = {};

  if (filtros.busqueda?.trim()) parametros.busqueda = filtros.busqueda.trim();
  if (filtros.estado && filtros.estado !== 'TODOS') parametros.estado = filtros.estado;
  if (filtros.fechaInicio) parametros.fechaInicio = filtros.fechaInicio;
  if (filtros.fechaFin) parametros.fechaFin = filtros.fechaFin;

  const respuesta = await clienteHttp.get('/pagos/historial', { params: parametros });
  return respuesta.data;
};

/**
 * Consulta el estado de salud del servidor y la conexión a la base de datos.
 */
export const consultarSaludServidor = async () => {
  const respuesta = await clienteHttp.get('/salud');
  return respuesta.data;
};

// ============================================================================
// SUSCRIPCIONES Y RENOVACIÓN POR BINANCE PAY
// ============================================================================

export const obtenerEstadoSuscripcion = async () => {
  const respuesta = await clienteHttp.get('/suscripcion/estado');
  return respuesta.data;
};

export const verificarPagoSuscripcion = async ({
  archivoComprobante,
  idTransaccionBinance
}) => {
  const formulario = new FormData();

  if (archivoComprobante) {
    formulario.append('comprobante', archivoComprobante);
  }
  if (idTransaccionBinance && idTransaccionBinance.trim()) {
    formulario.append('idTransaccionBinance', idTransaccionBinance.trim());
  }

  try {
    const respuesta = await clienteHttp.post('/suscripcion/verificar-pago', formulario, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return {
      codigoEstado: respuesta.status,
      datos: respuesta.data
    };
  } catch (error) {
    if (error.response) {
      return {
        codigoEstado: error.response.status,
        datos: error.response.data
      };
    }
    return {
      codigoEstado: 0,
      datos: {
        exito: false,
        mensaje:
          'No se pudo conectar con el servidor para validar el pago de suscripción.'
      }
    };
  }
};

// ============================================================================
// PANEL DE SUPER ADMINISTRADOR
// ============================================================================

export const obtenerPanelSuperAdmin = async () => {
  const respuesta = await clienteHttp.get('/superadmin/panel');
  return respuesta.data;
};

export const obtenerPagosSuperAdmin = async () => {
  const respuesta = await clienteHttp.get('/superadmin/pagos');
  return respuesta.data;
};

export const guardarConfiguracionPlataforma = async (datosConfiguracion) => {
  const respuesta = await clienteHttp.post('/superadmin/configuracion', datosConfiguracion);
  return respuesta.data;
};

export const actualizarSuscripcionEmpresa = async (empresaId, datosActualizacion) => {
  const respuesta = await clienteHttp.patch(
    `/superadmin/empresas/${empresaId}/suscripcion`,
    datosActualizacion
  );
  return respuesta.data;
};
