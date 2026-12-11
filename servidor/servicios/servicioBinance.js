import crypto from 'node:crypto';
import axios from 'axios';

const URL_BASE_BINANCE = 'https://api.binance.com';
const VENTANA_RECEPCION_MS = 60000;

/**
 * Consulta la hora oficial de Binance (GET /api/v3/time) para calcular el desfase exacto
 * respecto al reloj local y evitar errores -1021. Si falla por red, usa Date.now() como respaldo.
 */
const obtenerMarcaTiempoBinance = async () => {
  try {
    const respuesta = await axios.get(`${URL_BASE_BINANCE}/api/v3/time`, {
      timeout: 5000
    });
    const horaServidor = Number(respuesta?.data?.serverTime);

    if (Number.isFinite(horaServidor) && horaServidor > 0) {
      const desfase = horaServidor - Date.now();
      return Date.now() + desfase;
    }

    return Date.now();
  } catch {
    return Date.now();
  }
};

/**
 * Genera la firma HMAC-SHA256 exigida por los endpoints privados de Binance.
 */
const firmarConsultaBinance = (parametros, secretoApi) => {
  const parametrosUrl = new URLSearchParams();
  Object.entries(parametros).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') {
      parametrosUrl.append(clave, String(valor));
    }
  });

  const cadenaConsulta = parametrosUrl.toString();
  const firma = crypto
    .createHmac('sha256', secretoApi)
    .update(cadenaConsulta)
    .digest('hex');

  return `${cadenaConsulta}&signature=${firma}`;
};

/**
 * Ejecuta una petición GET firmada hacia la API privada de Binance
 * utilizando la marca de tiempo sincronizada con Binance y recvWindow de 60000 ms.
 */
const consultarEndpointPrivadoBinance = async (
  rutaEndpoint,
  parametros = {},
  { claveApiBinance, secretoApiBinance }
) => {
  const marcaTiempoSincronizada = await obtenerMarcaTiempoBinance();

  const parametrosConMarcaTiempo = {
    ...parametros,
    recvWindow: VENTANA_RECEPCION_MS,
    timestamp: marcaTiempoSincronizada
  };

  const consultaFirmada = firmarConsultaBinance(parametrosConMarcaTiempo, secretoApiBinance);
  const urlCompleta = `${URL_BASE_BINANCE}${rutaEndpoint}?${consultaFirmada}`;

  const respuesta = await axios.get(urlCompleta, {
    headers: {
      'X-MBX-APIKEY': claveApiBinance
    },
    timeout: 15000
  });

  return respuesta.data;
};

/**
 * Limpia un identificador para comparaciones seguras sin espacios ni diferencias de mayúsculas.
 */
const normalizarIdentificador = (valor) => {
  if (!valor) return '';
  return String(valor).replace(/\s+/g, '').trim().toLowerCase();
};

/**
 * Extrae el identificador real de un txId cuando Binance antepone "Internal transfer ".
 */
const limpiarTxIdInterno = (txId) => {
  if (!txId) return '';
  return String(txId).replace(/^Internal\s+transfer\s*/i, '').trim();
};

/**
 * Formatea una marca de tiempo en milisegundos de Binance a cadena ISO legible.
 */
const formatearFechaBinance = (marcaTiempo) => {
  if (!marcaTiempo) return '';
  const fecha = new Date(Number(marcaTiempo));
  return Number.isNaN(fecha.getTime()) ? String(marcaTiempo) : fecha.toISOString();
};

/**
 * Traduce los errores frecuentes de la API de Binance a mensajes claros en español.
 */
const interpretarErrorBinance = (error) => {
  const codigoBinance = error?.response?.data?.code;
  const mensajeBinance = error?.response?.data?.msg;

  if (codigoBinance === -2015 || codigoBinance === -2014) {
    return 'Credenciales de API de Binance inválidas, IP no autorizada o permisos insuficientes (se requiere permiso de Solo Lectura).';
  }
  if (codigoBinance === -1021) {
    return 'Desfase horario detectado con los servidores de Binance. Sincroniza el reloj del sistema e intenta nuevamente.';
  }
  if (mensajeBinance) {
    return `Error reportado por Binance (${codigoBinance ?? 'API'}): ${mensajeBinance}`;
  }
  if (error.code === 'ECONNABORTED' || error.code === 'ENOTFOUND') {
    return 'No se pudo establecer comunicación con los servidores de Binance. Verifica tu conexión a internet.';
  }
  return `No se pudo completar la consulta en Binance: ${error.message}`;
};

/**
 * Consulta secuencialmente Binance Pay y el historial de Depósitos / Transferencias Internas
 * usando las credenciales propias de la empresa autenticada.
 *
 * @param {string} idTransaccionBuscado - Order ID, Transaction ID, ID interno o TxID.
 * @param {{ claveApiBinance: string, secretoApiBinance: string }} credencialesEmpresa
 */
export const verificarPagoEnBinance = async (idTransaccionBuscado, credencialesEmpresa = {}) => {
  const claveApiBinance = credencialesEmpresa?.claveApiBinance?.trim() || '';
  const secretoApiBinance = credencialesEmpresa?.secretoApiBinance?.trim() || '';

  if (!claveApiBinance || !secretoApiBinance) {
    return {
      encontrado: false,
      motivo:
        'La empresa aún no ha configurado sus credenciales de Binance. Registra tu API Key y Secret Key en "Configurar APIs".'
    };
  }

  const idObjetivo = normalizarIdentificador(idTransaccionBuscado);
  if (!idObjetivo) {
    return {
      encontrado: false,
      motivo: 'El identificador de transacción está vacío.'
    };
  }

  const credencialesActivas = { claveApiBinance, secretoApiBinance };
  const erroresConsulta = [];

  // 1. Consulta prioritaria en Binance Pay (GET /sapi/v1/pay/transactions)
  try {
    const respuestaPay = await consultarEndpointPrivadoBinance(
      '/sapi/v1/pay/transactions',
      { limit: 100 },
      credencialesActivas
    );

    const listaTransaccionesPay = Array.isArray(respuestaPay?.data) ? respuestaPay.data : [];

    const coincidenciaPay = listaTransaccionesPay.find((registro) => {
      const idOrden = normalizarIdentificador(registro.orderId);
      const idOperacion = normalizarIdentificador(registro.transactionId);
      return idOrden === idObjetivo || idOperacion === idObjetivo;
    });

    if (coincidenciaPay) {
      const montoNumerico = parseFloat(coincidenciaPay.amount);

      if (!Number.isFinite(montoNumerico) || montoNumerico <= 0) {
        return {
          encontrado: false,
          tipoOperacion: 'BINANCE_PAY',
          motivo:
            'La operación existe en Binance Pay pero corresponde a un pago saliente o monto no positivo, no a un cobro recibido.'
        };
      }

      const remitentePay =
        coincidenciaPay.payerInfo?.name ||
        coincidenciaPay.payerInfo?.binanceId ||
        coincidenciaPay.payerInfo?.accountId ||
        'Usuario Binance Pay';

      return {
        encontrado: true,
        tipoOperacion: 'BINANCE_PAY',
        idOficial: String(coincidenciaPay.orderId || coincidenciaPay.transactionId),
        monto: montoNumerico,
        moneda: String(coincidenciaPay.currency || 'USDT').toUpperCase(),
        remitente: String(remitentePay),
        fechaBinance: formatearFechaBinance(coincidenciaPay.transactionTime),
        detalleCrudo: coincidenciaPay
      };
    }
  } catch (error) {
    erroresConsulta.push(`Binance Pay: ${interpretarErrorBinance(error)}`);
  }

  // 2. Consulta en Depósitos / Transferencias Internas (GET /sapi/v1/capital/deposit/hisrec)
  try {
    const listaDepositos = await consultarEndpointPrivadoBinance(
      '/sapi/v1/capital/deposit/hisrec',
      { limit: 1000 },
      credencialesActivas
    );

    const depositos = Array.isArray(listaDepositos) ? listaDepositos : [];

    const coincidenciaDeposito = depositos.find((deposito) => {
      const txIdNormalizado = normalizarIdentificador(deposito.txId);
      const txIdSinPrefijo = normalizarIdentificador(limpiarTxIdInterno(deposito.txId));
      const idDeposito = normalizarIdentificador(deposito.id);

      return (
        txIdNormalizado === idObjetivo ||
        txIdSinPrefijo === idObjetivo ||
        idDeposito === idObjetivo
      );
    });

    if (coincidenciaDeposito) {
      if (Number(coincidenciaDeposito.status) !== 1) {
        return {
          encontrado: false,
          tipoOperacion:
            Number(coincidenciaDeposito.transferType) === 1
              ? 'TRANSFERENCIA_INTERNA'
              : 'DEPOSITO_RED',
          motivo: `El registro fue hallado en el historial de depósitos de Binance, pero su estado actual (${coincidenciaDeposito.status}) indica que aún no está acreditado (se requiere estado 1).`
        };
      }

      const esTransferenciaInterna =
        Number(coincidenciaDeposito.transferType) === 1 ||
        String(coincidenciaDeposito.txId || '').toLowerCase().includes('internal');

      const montoNumerico = parseFloat(coincidenciaDeposito.amount);

      return {
        encontrado: true,
        tipoOperacion: esTransferenciaInterna ? 'TRANSFERENCIA_INTERNA' : 'DEPOSITO_RED',
        idOficial: String(coincidenciaDeposito.txId || coincidenciaDeposito.id),
        monto: Number.isFinite(montoNumerico) ? montoNumerico : 0,
        moneda: String(coincidenciaDeposito.coin || 'USDT').toUpperCase(),
        remitente: String(
          coincidenciaDeposito.address ||
            (esTransferenciaInterna ? 'Transferencia Interna Binance' : 'Depósito en Red')
        ),
        fechaBinance: formatearFechaBinance(coincidenciaDeposito.insertTime),
        detalleCrudo: coincidenciaDeposito
      };
    }
  } catch (error) {
    erroresConsulta.push(`Depósitos/Transferencias: ${interpretarErrorBinance(error)}`);
  }

  if (erroresConsulta.length === 2) {
    return {
      encontrado: false,
      motivo: erroresConsulta.join(' | ')
    };
  }

  return {
    encontrado: false,
    motivo:
      'No se encontró ninguna transacción recibida y acreditada con ese identificador en Binance Pay ni en el historial de depósitos/transferencias internas de tu empresa.'
  };
};

/**
 * Verifica exclusivamente en Binance Pay (/sapi/v1/pay/transactions) un pago de suscripción
 * recibido en la cuenta del Super Administrador, usando marca de tiempo sincronizada y recvWindow 60000.
 *
 * @param {string} idTransaccionBuscado
 * @param {{ claveApiBinance: string, secretoApiBinance: string }} credencialesSuperAdmin
 */
export const verificarPagoSuscripcionBinancePay = async (
  idTransaccionBuscado,
  credencialesSuperAdmin = {}
) => {
  const claveApiBinance = credencialesSuperAdmin?.claveApiBinance?.trim() || '';
  const secretoApiBinance = credencialesSuperAdmin?.secretoApiBinance?.trim() || '';

  if (!claveApiBinance || !secretoApiBinance) {
    return {
      encontrado: false,
      motivo:
        'El administrador de la plataforma aún no ha configurado las llaves de cobro de Binance Pay.'
    };
  }

  const idObjetivo = normalizarIdentificador(idTransaccionBuscado);
  if (!idObjetivo) {
    return {
      encontrado: false,
      motivo: 'El ID de orden o transacción de Binance Pay está vacío.'
    };
  }

  try {
    const respuestaPay = await consultarEndpointPrivadoBinance(
      '/sapi/v1/pay/transactions',
      { limit: 100 },
      { claveApiBinance, secretoApiBinance }
    );

    const listaTransacciones = Array.isArray(respuestaPay?.data) ? respuestaPay.data : [];

    const coincidencia = listaTransacciones.find((registro) => {
      const idOrden = normalizarIdentificador(registro.orderId);
      const idOperacion = normalizarIdentificador(registro.transactionId);
      return idOrden === idObjetivo || idOperacion === idObjetivo;
    });

    if (!coincidencia) {
      return {
        encontrado: false,
        motivo:
          'No se encontró ningún pago recibido en Binance Pay con ese ID de orden/transacción. Verifica el número e intenta nuevamente.'
      };
    }

    const montoNumerico = parseFloat(coincidencia.amount);
    if (!Number.isFinite(montoNumerico) || montoNumerico <= 0) {
      return {
        encontrado: false,
        motivo:
          'La operación hallada en Binance Pay no corresponde a un cobro recibido (monto no positivo).'
      };
    }

    const moneda = String(coincidencia.currency || '').trim().toUpperCase();
    const remitente =
      coincidencia.payerInfo?.name ||
      coincidencia.payerInfo?.binanceId ||
      coincidencia.payerInfo?.accountId ||
      'Cliente Binance Pay';

    return {
      encontrado: true,
      idOficial: String(coincidencia.orderId || coincidencia.transactionId),
      monto: montoNumerico,
      moneda,
      remitente: String(remitente),
      fechaBinance: formatearFechaBinance(coincidencia.transactionTime),
      detalleCrudo: coincidencia
    };
  } catch (error) {
    return {
      encontrado: false,
      motivo: `Error al consultar Binance Pay para validar la suscripción: ${interpretarErrorBinance(error)}`
    };
  }
};
