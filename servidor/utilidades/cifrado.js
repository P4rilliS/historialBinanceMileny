import crypto from 'node:crypto';

const ALGORITMO_CIFRADO = 'aes-256-gcm';
const LONGITUD_IV_BYTES = 12;

/**
 * Obtiene y valida la llave maestra de 32 bytes (64 caracteres hexadecimales)
 * desde las variables de entorno del servidor.
 */
const obtenerLlaveMaestra = () => {
  const llaveHex = process.env.LLAVE_MAESTRA_CIFRADO?.trim();

  if (!llaveHex || !/^[0-9a-fA-F]{64}$/.test(llaveHex)) {
    throw new Error(
      'La variable LLAVE_MAESTRA_CIFRADO debe tener exactamente 64 caracteres hexadecimales (32 bytes).'
    );
  }

  return Buffer.from(llaveHex, 'hex');
};

/**
 * Cifra un texto plano usando AES-256-GCM con IV aleatorio y etiqueta de autenticación.
 * Formato resultante: ivHex:etiquetaAutenticacionHex:contenidoCifradoHex
 *
 * @param {string} textoPlano
 * @returns {string}
 */
export const cifrarTexto = (textoPlano) => {
  if (textoPlano === undefined || textoPlano === null || String(textoPlano).trim() === '') {
    return '';
  }

  const llave = obtenerLlaveMaestra();
  const vectorInicializacion = crypto.randomBytes(LONGITUD_IV_BYTES);
  const cifrador = crypto.createCipheriv(ALGORITMO_CIFRADO, llave, vectorInicializacion);

  const cifrado = Buffer.concat([
    cifrador.update(String(textoPlano).trim(), 'utf8'),
    cifrador.final()
  ]);

  const etiquetaAutenticacion = cifrador.getAuthTag();

  return [
    vectorInicializacion.toString('hex'),
    etiquetaAutenticacion.toString('hex'),
    cifrado.toString('hex')
  ].join(':');
};

/**
 * Descifra un texto previamente protegido con cifrarTexto (AES-256-GCM).
 *
 * @param {string} textoCifrado
 * @returns {string}
 */
export const descifrarTexto = (textoCifrado) => {
  if (!textoCifrado || typeof textoCifrado !== 'string') {
    return '';
  }

  const partes = textoCifrado.split(':');
  if (partes.length !== 3) {
    throw new Error('Formato de dato cifrado inválido.');
  }

  const [ivHex, etiquetaHex, contenidoHex] = partes;
  const llave = obtenerLlaveMaestra();
  const vectorInicializacion = Buffer.from(ivHex, 'hex');
  const etiquetaAutenticacion = Buffer.from(etiquetaHex, 'hex');
  const contenidoCifrado = Buffer.from(contenidoHex, 'hex');

  const descifrador = crypto.createDecipheriv(ALGORITMO_CIFRADO, llave, vectorInicializacion);
  descifrador.setAuthTag(etiquetaAutenticacion);

  const textoPlano = Buffer.concat([
    descifrador.update(contenidoCifrado),
    descifrador.final()
  ]);

  return textoPlano.toString('utf8');
};

/**
 * Enmascara una clave sensible devolviendo "••••••••" seguido de sus últimos 4 caracteres.
 *
 * @param {string} clave
 * @returns {string}
 */
export const enmascararClave = (clave) => {
  if (!clave || typeof clave !== 'string') {
    return '';
  }

  const limpia = clave.trim();
  if (!limpia) {
    return '';
  }

  const ultimosCuatro = limpia.slice(-4);
  return `••••••••${ultimosCuatro}`;
};
