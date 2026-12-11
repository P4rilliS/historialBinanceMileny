import jwt from 'jsonwebtoken';

/**
 * Intermediario (middleware) que protege rutas privadas validando el token JWT
 * enviado en la cabecera Authorization: Bearer <token>.
 */
export const verificarSesion = (peticion, respuesta, siguiente) => {
  const cabeceraAutorizacion = peticion.headers.authorization || '';

  if (!cabeceraAutorizacion.startsWith('Bearer ')) {
    return respuesta.status(401).json({
      exito: false,
      mensaje: 'Acceso denegado. Debes iniciar sesión para continuar.'
    });
  }

  const token = cabeceraAutorizacion.slice(7).trim();
  if (!token) {
    return respuesta.status(401).json({
      exito: false,
      mensaje: 'Token de sesión no proporcionado.'
    });
  }

  const secretoJwt = process.env.SECRETO_JWT;
  if (!secretoJwt) {
    return respuesta.status(500).json({
      exito: false,
      mensaje: 'La variable SECRETO_JWT no está configurada en el servidor.'
    });
  }

  try {
    const cargaUtil = jwt.verify(token, secretoJwt);

    if (!cargaUtil?.empresaId) {
      return respuesta.status(401).json({
        exito: false,
        mensaje: 'El token de sesión no contiene una empresa válida.'
      });
    }

    peticion.empresaId = cargaUtil.empresaId;
    peticion.correoEmpresa = cargaUtil.correo || '';
    peticion.usuario = {
      empresaId: cargaUtil.empresaId,
      correo: cargaUtil.correo || '',
      rol: cargaUtil.rol || 'empresa',
      estadoSuscripcion: cargaUtil.estadoSuscripcion || 'prueba',
      fechaVencimientoSuscripcion: cargaUtil.fechaVencimientoSuscripcion || null
    };
    return siguiente();
  } catch {
    return respuesta.status(401).json({
      exito: false,
      mensaje: 'Tu sesión ha expirado o es inválida. Inicia sesión nuevamente.'
    });
  }
};
