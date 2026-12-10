/**
 * Formatea un monto numérico con separadores de miles y dos a seis decimales según necesidad.
 */
export const formatearMonto = (valor, moneda = 'USDT') => {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) {
    return `0.00 ${moneda}`;
  }

  const tieneMasDeDosDecimales = Math.abs(numero * 100 - Math.round(numero * 100)) > 0.0001;
  const textoNumero = numero.toLocaleString('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: tieneMasDeDosDecimales ? 6 : 2
  });

  return moneda ? `${textoNumero} ${moneda}` : textoNumero;
};

/**
 * Formatea una fecha ISO o cadena a formato legible en español.
 */
export const formatearFechaHora = (valorFecha) => {
  if (!valorFecha) return 'No disponible';
  const fecha = new Date(valorFecha);
  if (Number.isNaN(fecha.getTime())) {
    return String(valorFecha);
  }

  return fecha.toLocaleString('es-ES', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

/**
 * Devuelve una etiqueta legible para el tipo de operación de Binance.
 */
export const etiquetaTipoOperacion = (tipo) => {
  const mapa = {
    BINANCE_PAY: 'Binance Pay',
    TRANSFERENCIA_INTERNA: 'Transferencia Interna',
    DEPOSITO_RED: 'Depósito en Red',
    NO_IDENTIFICADO: 'No Identificado'
  };
  return mapa[tipo] || 'No Identificado';
};

/**
 * Devuelve una etiqueta legible para el origen de la verificación.
 */
export const etiquetaOrigenVerificacion = (origen) => {
  if (origen === 'CAPTURE_IA') return 'Capture (Inteligencia Artificial)';
  if (origen === 'ID_MANUAL') return 'ID Manual';
  return origen || 'No especificado';
};
