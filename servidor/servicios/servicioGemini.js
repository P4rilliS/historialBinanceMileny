import { GoogleGenAI, Type } from '@google/genai';

const TIPOS_OPERACION_VALIDOS = [
  'BINANCE_PAY',
  'TRANSFERENCIA_INTERNA',
  'DEPOSITO_RED',
  'NO_IDENTIFICADO'
];

/**
 * Esquema JSON estricto que exige a Gemini devolver siempre la misma estructura.
 */
const esquemaExtraccionComprobante = {
  type: Type.OBJECT,
  properties: {
    esComprobanteValido: {
      type: Type.BOOLEAN,
      description: 'Indica si la imagen corresponde realmente a un comprobante o recibo de pago/transferencia de Binance o criptomonedas.'
    },
    idTransaccion: {
      type: Type.STRING,
      description: 'Identificador limpio sin espacios: Order ID de Binance Pay, ID de transferencia interna o TxID / Hash de red.'
    },
    monto: {
      type: Type.NUMBER,
      description: 'Monto numérico de la transacción (valor positivo sin símbolos de moneda).'
    },
    moneda: {
      type: Type.STRING,
      description: 'Código de la criptomoneda o divisa en mayúsculas (por ejemplo: USDT, USDC, BTC, BNB).'
    },
    remitente: {
      type: Type.STRING,
      description: 'Nombre, apodo, correo parcial, Binance ID o dirección visible del remitente. Si no aparece, devolver "No especificado".'
    },
    fechaComprobante: {
      type: Type.STRING,
      description: 'Fecha y hora exacta visible en el comprobante, tal como aparece en la imagen.'
    },
    tipoOperacion: {
      type: Type.STRING,
      description: 'Tipo de operación detectado: BINANCE_PAY, TRANSFERENCIA_INTERNA, DEPOSITO_RED o NO_IDENTIFICADO.'
    },
    confianzaPorcentaje: {
      type: Type.NUMBER,
      description: 'Nivel de confianza de la extracción en una escala numérica de 0 a 100.'
    }
  },
  required: [
    'esComprobanteValido',
    'idTransaccion',
    'monto',
    'moneda',
    'remitente',
    'fechaComprobante',
    'tipoOperacion',
    'confianzaPorcentaje'
  ]
};

/**
 * Normaliza el tipo de operación devuelto por la IA a los valores admitidos por el modelo.
 */
const normalizarTipoOperacion = (tipoCrudo) => {
  if (!tipoCrudo || typeof tipoCrudo !== 'string') {
    return 'NO_IDENTIFICADO';
  }
  const limpio = tipoCrudo.trim().toUpperCase();
  if (TIPOS_OPERACION_VALIDOS.includes(limpio)) {
    return limpio;
  }
  if (limpio.includes('PAY')) return 'BINANCE_PAY';
  if (limpio.includes('INTERNA')) return 'TRANSFERENCIA_INTERNA';
  if (limpio.includes('RED') || limpio.includes('DEPOSITO') || limpio.includes('CHAIN')) {
    return 'DEPOSITO_RED';
  }
  return 'NO_IDENTIFICADO';
};

/**
 * Analiza el buffer de una imagen de comprobante utilizando Gemini 2.5 Flash
 * con salida JSON estructurada y validada por esquema.
 *
 * @param {Buffer} bufferImagen - Contenido binario de la imagen subida.
 * @param {string} mimeType - Tipo MIME de la imagen (ej. image/png, image/jpeg).
 * @param {string} [claveApiPersonalizada] - Clave Gemini propia de la empresa (opcional).
 */
export const analizarComprobanteConGemini = async (
  bufferImagen,
  mimeType,
  claveApiPersonalizada = ''
) => {
  const claveApiGemini = claveApiPersonalizada?.trim() || process.env.CLAVE_API_GEMINI?.trim();

  if (!claveApiGemini) {
    throw new Error(
      'No hay una clave API de Gemini disponible (ni personalizada ni de respaldo en servidor/.env).'
    );
  }

  const clienteIA = new GoogleGenAI({ apiKey: claveApiGemini });
  const imagenBase64 = bufferImagen.toString('base64');

  const instruccionAnalisis = [
    'Eres un auditor financiero experto en comprobantes de pago de Binance.',
    'Analiza cuidadosamente la imagen proporcionada y extrae los datos solicitados en formato JSON estricto.',
    'Reglas de extracción:',
    '1. Verifica si la imagen es realmente un comprobante de pago, recibo de Binance Pay, transferencia interna de Binance o depósito blockchain.',
    '2. Extrae el idTransaccion (Order ID de Binance Pay, ID de orden, ID de transferencia interna o TxID) completamente limpio y SIN ESPACIOS.',
    '3. Si hay varios códigos, prioriza el Order ID (en Binance Pay) o el TxID/ID interno (en transferencias/depósitos).',
    '4. Extrae el monto como número decimal positivo (ejemplo: 25.5) y la moneda en mayúsculas (ejemplo: USDT).',
    '5. Clasifica tipoOperacion estrictamente como: BINANCE_PAY, TRANSFERENCIA_INTERNA, DEPOSITO_RED o NO_IDENTIFICADO.',
    '6. Estima confianzaPorcentaje entre 0 y 100 según la nitidez y legibilidad del recibo.',
    '7. Si la imagen NO es un comprobante de pago válido o no contiene un identificador legible, marca esComprobanteValido en false y deja idTransaccion vacío.'
  ].join('\n');

  const respuesta = await clienteIA.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: [
      {
        inlineData: {
          data: imagenBase64,
          mimeType
        }
      },
      {
        text: instruccionAnalisis
      }
    ],
    config: {
      responseMimeType: 'application/json',
      responseSchema: esquemaExtraccionComprobante,
      temperature: 0.1
    }
  });

  const textoRespuesta = respuesta.text;
  if (!textoRespuesta) {
    throw new Error('Gemini no devolvió contenido al analizar el comprobante.');
  }

  let datosExtraidos;
  try {
    datosExtraidos = JSON.parse(textoRespuesta);
  } catch {
    throw new Error('La respuesta de Gemini no tuvo un formato JSON válido.');
  }

  const idLimpio = typeof datosExtraidos.idTransaccion === 'string'
    ? datosExtraidos.idTransaccion.replace(/\s+/g, '').trim()
    : '';

  const confianzaNormalizada = Number.isFinite(Number(datosExtraidos.confianzaPorcentaje))
    ? Math.min(100, Math.max(0, Math.round(Number(datosExtraidos.confianzaPorcentaje))))
    : 0;

  return {
    esComprobanteValido: Boolean(datosExtraidos.esComprobanteValido),
    idTransaccion: idLimpio,
    monto: Number.isFinite(Number(datosExtraidos.monto)) ? Number(datosExtraidos.monto) : 0,
    moneda: (datosExtraidos.moneda || 'USDT').toString().trim().toUpperCase(),
    remitente: (datosExtraidos.remitente || 'No especificado').toString().trim() || 'No especificado',
    fechaComprobante: (datosExtraidos.fechaComprobante || '').toString().trim(),
    tipoOperacion: normalizarTipoOperacion(datosExtraidos.tipoOperacion),
    confianzaPorcentaje: confianzaNormalizada
  };
};
