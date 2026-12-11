import Empresa from '../modelos/Empresa.js';
import ConfiguracionPlataforma from '../modelos/ConfiguracionPlataforma.js';

/**
 * Middleware de bloqueo por vencimiento de suscripción.
 * - Deja pasar siempre al Super Administrador.
 * - Bloquea con HTTP 402 si la cuenta está suspendida o superó su fecha de vencimiento.
 */
export const verificarSuscripcion = async (peticion, respuesta, siguiente) => {
  try {
    if (peticion.usuario?.rol === 'superadmin') {
      return siguiente();
    }

    const empresa = await Empresa.findById(peticion.empresaId);
    if (!empresa) {
      return respuesta.status(401).json({
        exito: false,
        mensaje: 'La empresa asociada a esta sesión no existe.'
      });
    }

    if (empresa.rol === 'superadmin') {
      return siguiente();
    }

    const ahora = new Date();
    const fechaVencimiento = empresa.fechaVencimientoSuscripcion
      ? new Date(empresa.fechaVencimientoSuscripcion)
      : null;

    const estaSuspendida = empresa.estadoSuscripcion === 'suspendida';
    const estaVencida = !fechaVencimiento || ahora > fechaVencimiento;

    if (estaSuspendida || estaVencida) {
      if (!estaSuspendida && empresa.estadoSuscripcion !== 'vencida') {
        empresa.estadoSuscripcion = 'vencida';
        await empresa.save();
      }

      const configuracion = await ConfiguracionPlataforma.findOne({ claveUnica: 'global' }).lean();
      const montoMensual = configuracion?.montoMensualUsdt || 5;

      const mensaje = estaSuspendida
        ? 'Tu cuenta empresarial se encuentra suspendida temporalmente. Comunícate con administración o regulariza tu suscripción.'
        : `Tu período de prueba o mensualidad ha vencido. Realiza el pago de ${montoMensual} USDT por Binance Pay para desbloquear el sistema.`;

      return respuesta.status(402).json({
        exito: false,
        codigo: 'SUSCRIPCION_VENCIDA',
        estadoSuscripcion: estaSuspendida ? 'suspendida' : 'vencida',
        fechaVencimientoSuscripcion: empresa.fechaVencimientoSuscripcion,
        mensaje
      });
    }

    return siguiente();
  } catch (error) {
    console.error('❌ Error en middleware verificarSuscripcion:', error);
    return respuesta.status(500).json({
      exito: false,
      mensaje: 'No se pudo validar el estado de suscripción de tu empresa.'
    });
  }
};
