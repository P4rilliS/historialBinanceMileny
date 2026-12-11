import express from 'express';
import multer from 'multer';
import Empresa from '../modelos/Empresa.js';
import Transaccion from '../modelos/Transaccion.js';
import { verificarSesion } from '../intermediarios/verificarSesion.js';
import { verificarSuscripcion } from '../middlewares/verificarSuscripcion.js';
import { descifrarTexto } from '../utilidades/cifrado.js';
import { analizarComprobanteConGemini } from '../servicios/servicioGemini.js';
import { verificarPagoEnBinance } from '../servicios/servicioBinance.js';

const enrutadorPagos = express.Router();

// Todas las rutas de pagos requieren sesión JWT válida
enrutadorPagos.use(verificarSesion);

const TIPOS_MIME_PERMITIDOS = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/bmp'
];

const cargadorMemoria = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024 // Máximo 8 MB
  },
  fileFilter: (_peticion, archivo, devolver) => {
    if (TIPOS_MIME_PERMITIDOS.includes(archivo.mimetype)) {
      devolver(null, true);
    } else {
      devolver(
        new Error('Formato de archivo no admitido. Sube una imagen PNG, JPG, WEBP o GIF.')
      );
    }
  }
});

/**
 * Middleware envoltorio para capturar errores de tamaño o formato de Multer con respuestas claras.
 */
const procesarArchivoComprobante = (peticion, respuesta, siguiente) => {
  cargadorMemoria.single('comprobante')(peticion, respuesta, (error) => {
    if (!error) {
      return siguiente();
    }

    const mensaje =
      error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE'
        ? 'La imagen supera el límite máximo permitido de 8 MB.'
        : error.message || 'No se pudo procesar la imagen adjunta.';

    return respuesta.status(400).json({
      exito: false,
      etapa: 'LECTURA_IA',
      mensaje
    });
  });
};

/**
 * Escapa caracteres especiales para consultas con expresiones regulares seguras en MongoDB.
 */
const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Incrementa el contador de intentos duplicados de una transacción ya registrada.
 */
const registrarIntentoDuplicado = async (registroExistente) => {
  registroExistente.intentosDuplicados = (registroExistente.intentosDuplicados || 0) + 1;
  await registroExistente.save();
  return registroExistente;
};

/**
 * POST /api/pagos/verificar
 * Protegida por JWT. Aísla todas las consultas y registros al empresaId de la sesión
 * y descifra en memoria las credenciales API exclusivas de esa empresa.
 */
enrutadorPagos.post(
  '/verificar',
  verificarSuscripcion,
  procesarArchivoComprobante,
  async (peticion, respuesta) => {
  try {
    const empresaId = peticion.empresaId;
    const empresa = await Empresa.findById(empresaId);

    if (!empresa) {
      return respuesta.status(401).json({
        exito: false,
        etapa: 'AUTENTICACION',
        mensaje: 'La empresa asociada a esta sesión ya no existe.'
      });
    }

    // Validar que la empresa haya configurado sus claves de Binance antes de auditar
    if (!empresa.claveApiBinanceCifrada || !empresa.secretoApiBinanceCifrado) {
      return respuesta.status(400).json({
        exito: false,
        etapa: 'CONFIGURACION_API',
        requiereConfiguracionBinance: true,
        mensaje:
          'Antes de verificar pagos debes guardar tu API Key y Secret Key de Binance en la pestaña "Configurar APIs".'
      });
    }

    // Descifrado exclusivamente en memoria (nunca se envía al frontend ni se escribe en logs)
    let claveApiBinance = '';
    let secretoApiBinance = '';
    let claveApiGeminiPersonalizada = '';

    try {
      claveApiBinance = descifrarTexto(empresa.claveApiBinanceCifrada);
      secretoApiBinance = descifrarTexto(empresa.secretoApiBinanceCifrado);
      if (empresa.claveApiGeminiCifrada) {
        claveApiGeminiPersonalizada = descifrarTexto(empresa.claveApiGeminiCifrada);
      }
    } catch {
      return respuesta.status(400).json({
        exito: false,
        etapa: 'CONFIGURACION_API',
        requiereConfiguracionBinance: true,
        mensaje:
          'No se pudieron descifrar las credenciales guardadas. Vuelve a ingresar tus claves en "Configurar APIs".'
      });
    }

    const archivoComprobante = peticion.file;
    const idManualRecibido = peticion.body?.idManual;

    let idTransaccion = '';
    let origenVerificacion = 'ID_MANUAL';
    let datosIA = null;

    // =========================================================================
    // PASO 1: LECTURA DE COMPROBANTE CON GEMINI IA O ID MANUAL
    // =========================================================================
    if (archivoComprobante) {
      origenVerificacion = 'CAPTURE_IA';
      try {
        datosIA = await analizarComprobanteConGemini(
          archivoComprobante.buffer,
          archivoComprobante.mimetype,
          claveApiGeminiPersonalizada
        );
      } catch (errorIA) {
        return respuesta.status(400).json({
          exito: false,
          etapa: 'LECTURA_IA',
          mensaje: `Error al analizar el comprobante con Gemini IA: ${errorIA.message}`
        });
      }

      if (!datosIA.esComprobanteValido || !datosIA.idTransaccion) {
        return respuesta.status(400).json({
          exito: false,
          etapa: 'LECTURA_IA',
          mensaje:
            'La imagen no parece ser un comprobante de pago válido de Binance o no contiene un ID de transacción legible.',
          datosIA
        });
      }

      idTransaccion = datosIA.idTransaccion.replace(/\s+/g, '').trim();
    } else {
      if (!idManualRecibido || !String(idManualRecibido).trim()) {
        return respuesta.status(400).json({
          exito: false,
          etapa: 'LECTURA_IA',
          mensaje: 'Debes adjuntar un capture del comprobante o ingresar un ID de transacción manual.'
        });
      }

      idTransaccion = String(idManualRecibido).replace(/\s+/g, '').trim();
    }

    // =========================================================================
    // PASO 2: FILTRO ANTI-DUPLICADO AISLADO POR EMPRESA EN MONGODB
    // =========================================================================
    const registroExistente = await Transaccion.findOne({ empresaId, idTransaccion });
    if (registroExistente) {
      const registroActualizado = await registrarIntentoDuplicado(registroExistente);
      return respuesta.status(409).json({
        exito: false,
        esDuplicado: true,
        etapa: 'CHEQUEO_MONGODB',
        mensaje:
          'Pago duplicado bloqueado: este identificador ya fue verificado y acreditado previamente en tu empresa.',
        datosIA,
        registroOriginal: registroActualizado
      });
    }

    // =========================================================================
    // PASO 3: VALIDACIÓN REAL CONTRA LA API OFICIAL DE BINANCE DE LA EMPRESA
    // =========================================================================
    const resultadoBinance = await verificarPagoEnBinance(idTransaccion, {
      claveApiBinance,
      secretoApiBinance
    });

    if (!resultadoBinance.encontrado) {
      return respuesta.status(404).json({
        exito: false,
        etapa: 'VERIFICACION_BINANCE',
        mensaje:
          resultadoBinance.motivo ||
          'No se encontró el pago acreditado en los registros oficiales de Binance.',
        datosIA,
        datosBinance: resultadoBinance
      });
    }

    // Verificación adicional por si Binance devuelve un idOficial distinto (ej. orderId vs transactionId)
    if (resultadoBinance.idOficial && resultadoBinance.idOficial !== idTransaccion) {
      const duplicadoPorIdOficial = await Transaccion.findOne({
        empresaId,
        idTransaccion: resultadoBinance.idOficial
      });

      if (duplicadoPorIdOficial) {
        const registroActualizado = await registrarIntentoDuplicado(duplicadoPorIdOficial);
        return respuesta.status(409).json({
          exito: false,
          esDuplicado: true,
          etapa: 'CHEQUEO_MONGODB',
          mensaje:
            'Pago duplicado bloqueado: el identificador oficial de esta operación ya existe en el historial de tu empresa.',
          datosIA,
          datosBinance: resultadoBinance,
          registroOriginal: registroActualizado
        });
      }
    }

    // =========================================================================
    // PASO 4: REGISTRO BLINDADO CON MONTO OFICIAL DE BINANCE Y empresaId
    // =========================================================================
    const monedaFinal = resultadoBinance.moneda || datosIA?.moneda || 'USDT';
    let observaciones = 'Pago confirmado directamente contra la API oficial de Binance.';

    if (datosIA && Number.isFinite(Number(datosIA.monto))) {
      const montoLeidoIA = Number(datosIA.monto);
      const diferenciaIA = Math.abs(resultadoBinance.monto - montoLeidoIA);
      if (diferenciaIA > 0.01) {
        const monedaIA = datosIA.moneda || monedaFinal;
        observaciones = `Pago confirmado en Binance por ${resultadoBinance.monto} ${monedaFinal} (la IA leyó ${montoLeidoIA} ${monedaIA} en el capture).`;
      }
    }

    const remitenteFinal =
      resultadoBinance.remitente && resultadoBinance.remitente !== 'No especificado'
        ? resultadoBinance.remitente
        : datosIA?.remitente || 'No especificado';

    const fechaComprobanteFinal =
      datosIA?.fechaComprobante || resultadoBinance.fechaBinance || '';

    try {
      const nuevaTransaccion = await Transaccion.create({
        empresaId,
        idTransaccion,
        origenVerificacion,
        tipoOperacionBinance: resultadoBinance.tipoOperacion || 'NO_IDENTIFICADO',
        monto: resultadoBinance.monto,
        moneda: monedaFinal,
        remitente: remitenteFinal,
        fechaComprobante: fechaComprobanteFinal,
        estado: 'VERIFICADO',
        intentosDuplicados: 0,
        datosCrudosIA: datosIA,
        datosCrudosBinance: resultadoBinance.detalleCrudo || resultadoBinance,
        observaciones
      });

      return respuesta.status(201).json({
        exito: true,
        etapa: 'REGISTRO_BLINDADO',
        mensaje: 'Pago verificado exitosamente en Binance y blindado en MongoDB.',
        datosIA,
        datosBinance: resultadoBinance,
        transaccion: nuevaTransaccion
      });
    } catch (errorGuardado) {
      // Candado de concurrencia: error 11000 del índice compuesto único { empresaId, idTransaccion }
      if (errorGuardado?.code === 11000) {
        const registroConcurrente = await Transaccion.findOne({ empresaId, idTransaccion });
        if (registroConcurrente) {
          await registrarIntentoDuplicado(registroConcurrente);
        }
        return respuesta.status(409).json({
          exito: false,
          esDuplicado: true,
          etapa: 'CHEQUEO_MONGODB',
          mensaje:
            'Pago duplicado bloqueado por índice único concurrente en tu empresa.',
          datosIA,
          datosBinance: resultadoBinance,
          registroOriginal: registroConcurrente
        });
      }
      throw errorGuardado;
    }
  } catch (errorGeneral) {
    console.error('❌ Error inesperado en POST /api/pagos/verificar:', errorGeneral);
    return respuesta.status(500).json({
      exito: false,
      etapa: 'REGISTRO_BLINDADO',
      mensaje: `Error interno del servidor durante la auditoría: ${errorGeneral.message}`
    });
  }
});

/**
 * GET /api/pagos/historial
 * Protegida por JWT. Consulta únicamente las transacciones y KPIs pertenecientes a la empresa en sesión.
 */
enrutadorPagos.get('/historial', async (peticion, respuesta) => {
  try {
    const { busqueda, estado, fechaInicio, fechaFin } = peticion.query;
    const filtroConsulta = {
      empresaId: peticion.empresaId
    };

    if (busqueda && String(busqueda).trim() !== '') {
      const expresionBusqueda = new RegExp(escaparRegex(String(busqueda).trim()), 'i');
      filtroConsulta.$or = [
        { idTransaccion: expresionBusqueda },
        { remitente: expresionBusqueda }
      ];
    }

    if (estado && ['VERIFICADO', 'MONTO_DISCREPANTE'].includes(String(estado).trim())) {
      filtroConsulta.estado = String(estado).trim();
    }

    if (fechaInicio || fechaFin) {
      filtroConsulta.fechaRegistro = {};

      if (fechaInicio) {
        const inicio = new Date(`${fechaInicio}T00:00:00.000Z`);
        if (!Number.isNaN(inicio.getTime())) {
          filtroConsulta.fechaRegistro.$gte = inicio;
        }
      }

      if (fechaFin) {
        const fin = new Date(`${fechaFin}T23:59:59.999Z`);
        if (!Number.isNaN(fin.getTime())) {
          filtroConsulta.fechaRegistro.$lte = fin;
        }
      }

      if (Object.keys(filtroConsulta.fechaRegistro).length === 0) {
        delete filtroConsulta.fechaRegistro;
      }
    }

    const transacciones = await Transaccion.find(filtroConsulta)
      .sort({ fechaRegistro: -1 })
      .lean();

    const resumen = transacciones.reduce(
      (acumulado, registro) => {
        const montoRegistro = Number(registro.monto) || 0;
        if (registro.estado === 'VERIFICADO') {
          acumulado.totalVerificado += montoRegistro;
          acumulado.cantidadVerificados += 1;
        } else {
          acumulado.cantidadDiscrepantes += 1;
        }
        acumulado.totalAcreditado += montoRegistro;
        acumulado.intentosDuplicadosBloqueados += Number(registro.intentosDuplicados) || 0;
        return acumulado;
      },
      {
        totalVerificado: 0,
        totalAcreditado: 0,
        cantidadVerificados: 0,
        cantidadDiscrepantes: 0,
        intentosDuplicadosBloqueados: 0
      }
    );

    resumen.totalVerificado = Number(resumen.totalVerificado.toFixed(2));
    resumen.totalAcreditado = Number(resumen.totalAcreditado.toFixed(2));

    return respuesta.status(200).json({
      exito: true,
      transacciones,
      resumen
    });
  } catch (errorHistorial) {
    console.error('❌ Error al consultar historial de pagos:', errorHistorial);
    return respuesta.status(500).json({
      exito: false,
      mensaje: `No se pudo recuperar el historial de pagos: ${errorHistorial.message}`
    });
  }
});

export default enrutadorPagos;
