import express from 'express';
import multer from 'multer';
import Empresa from '../modelos/Empresa.js';
import ConfiguracionPlataforma from '../modelos/ConfiguracionPlataforma.js';
import PagoSuscripcion from '../modelos/PagoSuscripcion.js';
import { verificarSesion } from '../intermediarios/verificarSesion.js';
import { descifrarTexto } from '../utilidades/cifrado.js';
import { analizarComprobanteConGemini } from '../servicios/servicioGemini.js';
import { verificarPagoSuscripcionBinancePay } from '../servicios/servicioBinance.js';
import {
  construirPerfilPublico,
  generarTokenSesion,
  sincronizarEstadoEmpresa
} from '../controladores/controladorAutenticacion.js';

const enrutadorSuscripcion = express.Router();

enrutadorSuscripcion.use(verificarSesion);

const TREINTA_DIAS_MS = 30 * 24 * 60 * 60 * 1000;
const BINANCE_PAY_ID_POR_DEFECTO = '58970158';
const MONTO_MENSUAL_POR_DEFECTO = 5;

const TIPOS_MIME_PERMITIDOS = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/bmp'
];

const cargadorComprobanteSuscripcion = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024
  },
  fileFilter: (_peticion, archivo, devolver) => {
    if (TIPOS_MIME_PERMITIDOS.includes(archivo.mimetype)) {
      devolver(null, true);
    } else {
      devolver(
        new Error('Formato de imagen no admitido. Sube un archivo PNG, JPG, WEBP o GIF.')
      );
    }
  }
});

const procesarImagenSuscripcion = (peticion, respuesta, siguiente) => {
  cargadorComprobanteSuscripcion.single('comprobante')(peticion, respuesta, (error) => {
    if (!error) return siguiente();
    const mensaje =
      error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE'
        ? 'La imagen supera el límite máximo permitido de 8 MB.'
        : error.message || 'No se pudo procesar la imagen adjunta.';
    return respuesta.status(400).json({ exito: false, mensaje });
  });
};

/**
 * Obtiene (o crea con valores por defecto) el documento global de configuración de la plataforma.
 */
const obtenerOCrearConfiguracionGlobal = async () => {
  let configuracion = await ConfiguracionPlataforma.findOne({ claveUnica: 'global' });
  if (!configuracion) {
    configuracion = await ConfiguracionPlataforma.create({
      claveUnica: 'global',
      binancePayId: BINANCE_PAY_ID_POR_DEFECTO,
      montoMensualUsdt: MONTO_MENSUAL_POR_DEFECTO
    });
  } else if (!configuracion.binancePayId) {
    configuracion.binancePayId = BINANCE_PAY_ID_POR_DEFECTO;
    await configuracion.save();
  }
  return configuracion;
};

/**
 * Obtiene y descifra en memoria las llaves API de Binance del Super Administrador.
 * Prioriza el perfil Empresa con rol 'superadmin' (o correo CORREO_SUPERADMIN)
 * y usa ConfiguracionPlataforma como respaldo si el perfil del superadmin estuviera vacío.
 */
const obtenerCredencialesCobroSuperAdmin = async (configuracion) => {
  const correoAdminEnv = (process.env.CORREO_SUPERADMIN || '').trim().toLowerCase();

  const filtroSuperAdmin = correoAdminEnv
    ? { $or: [{ rol: 'superadmin' }, { correo: correoAdminEnv }] }
    : { rol: 'superadmin' };

  const cuentaSuperAdmin = await Empresa.findOne(filtroSuperAdmin).select(
    'claveApiBinanceCifrada secretoApiBinanceCifrado'
  );

  // 1. Prioridad: llaves ya guardadas en la cuenta del Super Administrador
  if (
    cuentaSuperAdmin?.claveApiBinanceCifrada &&
    cuentaSuperAdmin?.secretoApiBinanceCifrado
  ) {
    return {
      disponible: true,
      origen: 'PERFIL_SUPERADMIN',
      claveApiBinance: descifrarTexto(cuentaSuperAdmin.claveApiBinanceCifrada),
      secretoApiBinance: descifrarTexto(cuentaSuperAdmin.secretoApiBinanceCifrado)
    };
  }

  // 2. Respaldo: llaves almacenadas en ConfiguracionPlataforma
  if (
    configuracion?.apiKeyBinanceCifrada &&
    configuracion?.secretKeyBinanceCifrada
  ) {
    return {
      disponible: true,
      origen: 'CONFIGURACION_PLATAFORMA',
      claveApiBinance: descifrarTexto(configuracion.apiKeyBinanceCifrada),
      secretoApiBinance: descifrarTexto(configuracion.secretKeyBinanceCifrada)
    };
  }

  return {
    disponible: false,
    origen: null,
    claveApiBinance: '',
    secretoApiBinance: ''
  };
};

/**
 * GET /api/suscripcion/estado
 * Devuelve el estado de suscripción, tiempo restante y datos públicos de cobro por Binance Pay
 * con Pay ID por defecto '58970158' y monto mensual de 5 USDT.
 */
enrutadorSuscripcion.get('/estado', async (peticion, respuesta) => {
  try {
    const empresa = await Empresa.findById(peticion.empresaId);
    if (!empresa) {
      return respuesta.status(404).json({
        exito: false,
        mensaje: 'No se encontró la empresa en sesión.'
      });
    }

    await sincronizarEstadoEmpresa(empresa);
    const configuracion = await obtenerOCrearConfiguracionGlobal();

    let cobroAutomaticoDisponible = false;
    try {
      const credenciales = await obtenerCredencialesCobroSuperAdmin(configuracion);
      cobroAutomaticoDisponible = credenciales.disponible;
    } catch {
      cobroAutomaticoDisponible = false;
    }

    const ahoraMs = Date.now();
    const vencimientoMs = empresa.fechaVencimientoSuscripcion
      ? new Date(empresa.fechaVencimientoSuscripcion).getTime()
      : 0;
    const diferenciaMs = Math.max(0, vencimientoMs - ahoraMs);
    const horasRestantes = Math.ceil(diferenciaMs / (1000 * 60 * 60));
    const diasRestantes = Math.ceil(diferenciaMs / (1000 * 60 * 60 * 24));

    return respuesta.status(200).json({
      exito: true,
      suscripcion: {
        rol: empresa.rol,
        estadoSuscripcion: empresa.estadoSuscripcion,
        fechaVencimientoSuscripcion: empresa.fechaVencimientoSuscripcion,
        diasPruebaOtorgados: empresa.diasPruebaOtorgados ?? 3,
        horasRestantes,
        diasRestantes,
        bloqueada:
          empresa.rol !== 'superadmin' &&
          (empresa.estadoSuscripcion === 'vencida' ||
            empresa.estadoSuscripcion === 'suspendida')
      },
      datosPago: {
        binancePayId: configuracion.binancePayId || BINANCE_PAY_ID_POR_DEFECTO,
        nombreReceptorPay: configuracion.nombreReceptorPay || 'Auditoría Binance IA',
        montoMensualUsdt: configuracion.montoMensualUsdt ?? MONTO_MENSUAL_POR_DEFECTO,
        instruccionesPago:
          configuracion.instruccionesPago ||
          'Envía exactamente 5 USDT mediante Binance Pay al ID indicado y sube el capture o pega el ID de orden para activar tu cuenta al instante.',
        diasPruebaGratuita: configuracion.diasPruebaGratuita ?? 3,
        cobroAutomaticoDisponible
      }
    });
  } catch (error) {
    console.error('❌ Error en GET /api/suscripcion/estado:', error);
    return respuesta.status(500).json({
      exito: false,
      mensaje: `No se pudo obtener el estado de suscripción: ${error.message}`
    });
  }
});

/**
 * POST /api/suscripcion/verificar-pago
 * Valida automáticamente un pago de mensualidad (>= 5 USDT) en Binance Pay
 * usando las llaves API guardadas en la cuenta del Super Administrador
 * (con respaldo en ConfiguracionPlataforma) y suma 30 días al instante.
 */
enrutadorSuscripcion.post(
  '/verificar-pago',
  procesarImagenSuscripcion,
  async (peticion, respuesta) => {
    try {
      const empresa = await Empresa.findById(peticion.empresaId);
      if (!empresa) {
        return respuesta.status(401).json({
          exito: false,
          mensaje: 'La empresa en sesión no existe.'
        });
      }

      const configuracion = await obtenerOCrearConfiguracionGlobal();
      const montoMinimoRequerido =
        Number(configuracion.montoMensualUsdt) || MONTO_MENSUAL_POR_DEFECTO;

      // Descifrar llaves de cobro desde el perfil del Super Admin (o respaldo global)
      let credencialesCobro;
      try {
        credencialesCobro = await obtenerCredencialesCobroSuperAdmin(configuracion);
      } catch {
        return respuesta.status(500).json({
          exito: false,
          etapa: 'CONFIGURACION_PLATAFORMA',
          mensaje:
            'No se pudieron descifrar las llaves de cobro del administrador. Contacta a soporte.'
        });
      }

      if (!credencialesCobro.disponible) {
        return respuesta.status(503).json({
          exito: false,
          etapa: 'CONFIGURACION_PLATAFORMA',
          mensaje:
            'El administrador aún no ha vinculado sus llaves API de Binance en su perfil. Intenta más tarde o contacta soporte.'
        });
      }

      let idTransaccionBinance = String(peticion.body?.idTransaccionBinance || '')
        .replace(/\s+/g, '')
        .trim();
      let datosIA = null;

      // Paso 1: Si se subió imagen, analizar con IA para extraer el ID de orden/transacción
      if (peticion.file) {
        try {
          datosIA = await analizarComprobanteConGemini(
            peticion.file.buffer,
            peticion.file.mimetype
          );
        } catch (errorIA) {
          return respuesta.status(400).json({
            exito: false,
            etapa: 'LECTURA_IA',
            mensaje: `No se pudo analizar la imagen del comprobante: ${errorIA.message}`
          });
        }

        if (!datosIA.esComprobanteValido || !datosIA.idTransaccion) {
          return respuesta.status(400).json({
            exito: false,
            etapa: 'LECTURA_IA',
            mensaje:
              'La imagen no parece ser un comprobante válido de Binance Pay o no contiene un ID de orden legible.',
            datosIA
          });
        }

        idTransaccionBinance = datosIA.idTransaccion.replace(/\s+/g, '').trim();
      }

      if (!idTransaccionBinance) {
        return respuesta.status(400).json({
          exito: false,
          etapa: 'LECTURA_IA',
          mensaje:
            'Sube el capture del pago de Binance Pay o escribe el ID de orden / transacción.'
        });
      }

      // Paso 2: Candado anti-duplicados global en PagoSuscripcion
      const pagoDuplicado = await PagoSuscripcion.findOne({ idTransaccionBinance });
      if (pagoDuplicado) {
        return respuesta.status(409).json({
          exito: false,
          esDuplicado: true,
          etapa: 'CHEQUEO_DUPLICADO',
          mensaje:
            'Comprobante duplicado rechazado: este ID de Binance Pay ya fue utilizado anteriormente para activar una suscripción.',
          datosIA,
          registroOriginal: {
            idTransaccion: pagoDuplicado.idTransaccionBinance,
            monto: pagoDuplicado.montoUsdt,
            moneda: pagoDuplicado.moneda,
            tipoOperacionBinance: 'BINANCE_PAY',
            remitente: 'Suscripción Mensual',
            fechaRegistro: pagoDuplicado.fechaRegistro || pagoDuplicado.fechaTransaccion,
            intentosDuplicados: 1
          }
        });
      }

      // Paso 3: Consultar Binance Pay usando las llaves del Super Administrador
      const resultadoBinance = await verificarPagoSuscripcionBinancePay(idTransaccionBinance, {
        claveApiBinance: credencialesCobro.claveApiBinance,
        secretoApiBinance: credencialesCobro.secretoApiBinance
      });

      if (!resultadoBinance.encontrado) {
        return respuesta.status(404).json({
          exito: false,
          etapa: 'VERIFICACION_BINANCE',
          mensaje: resultadoBinance.motivo,
          datosIA
        });
      }

      // Validar que la moneda sea USDT
      if (resultadoBinance.moneda !== 'USDT') {
        return respuesta.status(400).json({
          exito: false,
          etapa: 'VERIFICACION_BINANCE',
          mensaje: `El pago debe realizarse en USDT. La operación encontrada fue recibida en ${resultadoBinance.moneda}.`,
          datosIA
        });
      }

      // Validar que el monto sea >= montoMensualUsdt (por defecto 5 USDT)
      if (resultadoBinance.monto + 0.0001 < montoMinimoRequerido) {
        return respuesta.status(400).json({
          exito: false,
          etapa: 'VERIFICACION_BINANCE',
          mensaje: `El monto acreditado (${resultadoBinance.monto} USDT) es menor al costo de la mensualidad (${montoMinimoRequerido} USDT).`,
          datosIA
        });
      }

      // Validar duplicado por idOficial si difiere del ID ingresado
      const idOficialFinal = resultadoBinance.idOficial || idTransaccionBinance;
      if (idOficialFinal !== idTransaccionBinance) {
        const duplicadoOficial = await PagoSuscripcion.findOne({
          idTransaccionBinance: idOficialFinal
        });
        if (duplicadoOficial) {
          return respuesta.status(409).json({
            exito: false,
            esDuplicado: true,
            etapa: 'CHEQUEO_DUPLICADO',
            mensaje:
              'Comprobante duplicado rechazado: el identificador oficial de este pago ya fue aplicado a una membresía.',
            datosIA
          });
        }
      }

      // Paso 4: Registrar el pago y sumar 30 días a la suscripción de la empresa cliente
      try {
        const nuevoPago = await PagoSuscripcion.create({
          empresaId: empresa._id,
          idTransaccionBinance: idOficialFinal,
          montoUsdt: resultadoBinance.monto,
          moneda: 'USDT',
          fechaTransaccion: resultadoBinance.fechaBinance
            ? new Date(resultadoBinance.fechaBinance)
            : new Date(),
          diasAgregados: 30,
          estado: 'aprobado',
          datosVerificacion: {
            remitente: resultadoBinance.remitente,
            datosIA,
            binance: resultadoBinance.detalleCrudo
          }
        });

        const baseTiempo = Math.max(
          Date.now(),
          empresa.fechaVencimientoSuscripcion
            ? new Date(empresa.fechaVencimientoSuscripcion).getTime()
            : 0
        );
        const nuevaFechaVencimiento = new Date(baseTiempo + TREINTA_DIAS_MS);

        empresa.fechaVencimientoSuscripcion = nuevaFechaVencimiento;
        empresa.estadoSuscripcion = 'activa';
        await empresa.save();

        const nuevoToken = generarTokenSesion(empresa);

        return respuesta.status(201).json({
          exito: true,
          mensaje:
            '¡Suscripción activada con éxito! Se han sumado 30 días a tu cuenta empresarial.',
          pago: nuevoPago,
          nuevaFechaVencimiento,
          empresa: construirPerfilPublico(empresa),
          token: nuevoToken,
          datosIA,
          transaccion: {
            idTransaccion: nuevoPago.idTransaccionBinance,
            monto: nuevoPago.montoUsdt,
            moneda: 'USDT',
            tipoOperacionBinance: 'BINANCE_PAY',
            remitente: resultadoBinance.remitente || empresa.nombreEmpresa,
            fechaRegistro: nuevoPago.fechaRegistro || new Date(),
            observaciones: `Membresía renovada por 30 días hasta ${nuevaFechaVencimiento.toLocaleDateString('es-ES')}.`
          }
        });
      } catch (errorGuardado) {
        if (errorGuardado?.code === 11000) {
          return respuesta.status(409).json({
            exito: false,
            esDuplicado: true,
            etapa: 'CHEQUEO_DUPLICADO',
            mensaje:
              'Comprobante duplicado bloqueado por índice único concurrente en suscripciones.'
          });
        }
        throw errorGuardado;
      }
    } catch (errorGeneral) {
      console.error('❌ Error en POST /api/suscripcion/verificar-pago:', errorGeneral);
      return respuesta.status(500).json({
        exito: false,
        mensaje: `Error interno al verificar el pago de suscripción: ${errorGeneral.message}`
      });
    }
  }
);

export default enrutadorSuscripcion;
