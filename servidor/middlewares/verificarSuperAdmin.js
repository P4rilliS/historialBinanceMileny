import Empresa from '../modelos/Empresa.js';

/**
 * Middleware que restringe el acceso estrictamente a cuentas con rol 'superadmin'.
 */
export const verificarSuperAdmin = async (peticion, respuesta, siguiente) => {
  try {
    const empresa = await Empresa.findById(peticion.empresaId).select('rol correo');

    if (!empresa) {
      return respuesta.status(401).json({
        exito: false,
        mensaje: 'Sesión inválida o cuenta inexistente.'
      });
    }

    const correoSuperAdminEnv = (process.env.CORREO_SUPERADMIN || '').trim().toLowerCase();
    const coincidePorEnv =
      Boolean(correoSuperAdminEnv) &&
      empresa.correo.trim().toLowerCase() === correoSuperAdminEnv;

    if (empresa.rol !== 'superadmin' && !coincidePorEnv) {
      return respuesta.status(403).json({
        exito: false,
        mensaje: 'Acceso denegado. Esta sección es exclusiva para el Super Administrador.'
      });
    }

    if (empresa.rol !== 'superadmin' && coincidePorEnv) {
      empresa.rol = 'superadmin';
      empresa.estadoSuscripcion = 'activa';
      await empresa.save();
    }

    return siguiente();
  } catch (error) {
    console.error('❌ Error en middleware verificarSuperAdmin:', error);
    return respuesta.status(500).json({
      exito: false,
      mensaje: 'Error al verificar privilegios de administrador.'
    });
  }
};
