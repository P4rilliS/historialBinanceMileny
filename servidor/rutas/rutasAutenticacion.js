import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Empresa from '../modelos/Empresa.js';
import { verificarSesion } from '../intermediarios/verificarSesion.js';
import { cifrarTexto, enmascararClave } from '../utilidades/cifrado.js';

const enrutadorAutenticacion = express.Router();

const EXPRESION_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Proyecta únicamente los datos públicos y seguros de una empresa.
 * Nunca devuelve hashes ni claves API (ni cifradas ni descifradas).
 */
const construirPerfilPublico = (empresa) => ({
  id: empresa._id,
  nombreEmpresa: empresa.nombreEmpresa,
  correo: empresa.correo,
  binanceConfigurado: Boolean(
    empresa.claveApiBinanceCifrada && empresa.secretoApiBinanceCifrado
  ),
  ultimosDigitosBinance: empresa.ultimosDigitosBinance || '',
  geminiPersonalizado: Boolean(empresa.claveApiGeminiCifrada),
  fechaRegistro: empresa.fechaRegistro
});

/**
 * Genera un token JWT firmado para la empresa autenticada.
 */
const generarTokenSesion = (empresa) => {
  const secretoJwt = process.env.SECRETO_JWT;
  if (!secretoJwt) {
    throw new Error('La variable SECRETO_JWT no está definida en servidor/.env');
  }

  return jwt.sign(
    {
      empresaId: String(empresa._id),
      correo: empresa.correo,
      nombreEmpresa: empresa.nombreEmpresa
    },
    secretoJwt,
    { expiresIn: '7d' }
  );
};

/**
 * POST /api/autenticacion/registrar
 * Registra una nueva empresa con contraseña hasheada mediante bcryptjs.
 */
enrutadorAutenticacion.post('/registrar', async (peticion, respuesta) => {
  try {
    const nombreEmpresa = String(peticion.body?.nombreEmpresa || '').trim();
    const correo = String(peticion.body?.correo || '').trim().toLowerCase();
    const contrasena = String(peticion.body?.contrasena || '');

    if (nombreEmpresa.length < 2) {
      return respuesta.status(400).json({
        exito: false,
        mensaje: 'Ingresa un nombre de empresa válido (mínimo 2 caracteres).'
      });
    }

    if (!EXPRESION_CORREO.test(correo)) {
      return respuesta.status(400).json({
        exito: false,
        mensaje: 'Ingresa un correo electrónico válido.'
      });
    }

    if (contrasena.length < 6) {
      return respuesta.status(400).json({
        exito: false,
        mensaje: 'La contraseña debe tener al menos 6 caracteres.'
      });
    }

    const empresaExistente = await Empresa.findOne({ correo });
    if (empresaExistente) {
      return respuesta.status(409).json({
        exito: false,
        mensaje: 'Ya existe una empresa registrada con este correo electrónico.'
      });
    }

    const contrasenaHash = await bcrypt.hash(contrasena, 10);

    const nuevaEmpresa = await Empresa.create({
      nombreEmpresa,
      correo,
      contrasenaHash
    });

    const token = generarTokenSesion(nuevaEmpresa);

    return respuesta.status(201).json({
      exito: true,
      mensaje: 'Empresa registrada correctamente.',
      token,
      empresa: construirPerfilPublico(nuevaEmpresa)
    });
  } catch (error) {
    if (error?.code === 11000) {
      return respuesta.status(409).json({
        exito: false,
        mensaje: 'Ya existe una empresa registrada con este correo electrónico.'
      });
    }
    console.error('❌ Error en POST /api/autenticacion/registrar:', error);
    return respuesta.status(500).json({
      exito: false,
      mensaje: `No se pudo completar el registro: ${error.message}`
    });
  }
});

/**
 * POST /api/autenticacion/iniciar-sesion
 * Valida las credenciales de una empresa y devuelve un JWT de sesión.
 */
enrutadorAutenticacion.post('/iniciar-sesion', async (peticion, respuesta) => {
  try {
    const correo = String(peticion.body?.correo || '').trim().toLowerCase();
    const contrasena = String(peticion.body?.contrasena || '');

    if (!correo || !contrasena) {
      return respuesta.status(400).json({
        exito: false,
        mensaje: 'Debes ingresar tu correo electrónico y contraseña.'
      });
    }

    const empresa = await Empresa.findOne({ correo });
    if (!empresa) {
      return respuesta.status(401).json({
        exito: false,
        mensaje: 'Correo electrónico o contraseña incorrectos.'
      });
    }

    const contrasenaValida = await bcrypt.compare(contrasena, empresa.contrasenaHash);
    if (!contrasenaValida) {
      return respuesta.status(401).json({
        exito: false,
        mensaje: 'Correo electrónico o contraseña incorrectos.'
      });
    }

    const token = generarTokenSesion(empresa);

    return respuesta.status(200).json({
      exito: true,
      mensaje: 'Sesión iniciada correctamente.',
      token,
      empresa: construirPerfilPublico(empresa)
    });
  } catch (error) {
    console.error('❌ Error en POST /api/autenticacion/iniciar-sesion:', error);
    return respuesta.status(500).json({
      exito: false,
      mensaje: `Error al iniciar sesión: ${error.message}`
    });
  }
});

/**
 * GET /api/autenticacion/perfil
 * Devuelve el perfil público de la empresa autenticada sin exponer claves descifradas.
 */
enrutadorAutenticacion.get('/perfil', verificarSesion, async (peticion, respuesta) => {
  try {
    const empresa = await Empresa.findById(peticion.empresaId);
    if (!empresa) {
      return respuesta.status(404).json({
        exito: false,
        mensaje: 'No se encontró la empresa asociada a esta sesión.'
      });
    }

    return respuesta.status(200).json({
      exito: true,
      empresa: construirPerfilPublico(empresa)
    });
  } catch (error) {
    console.error('❌ Error en GET /api/autenticacion/perfil:', error);
    return respuesta.status(500).json({
      exito: false,
      mensaje: `No se pudo obtener el perfil de la empresa: ${error.message}`
    });
  }
});

/**
 * PUT /api/autenticacion/claves-api
 * Cifra con AES-256-GCM y guarda las claves API de Binance (y opcionalmente Gemini)
 * pertenecientes exclusivamente a la empresa en sesión.
 */
enrutadorAutenticacion.put('/claves-api', verificarSesion, async (peticion, respuesta) => {
  try {
    const claveApiBinance = String(peticion.body?.claveApiBinance || '').trim();
    const secretoApiBinance = String(peticion.body?.secretoApiBinance || '').trim();
    const claveApiGemini = String(peticion.body?.claveApiGemini || '').trim();
    const eliminarGeminiPersonalizado = Boolean(peticion.body?.eliminarGeminiPersonalizado);

    const empresa = await Empresa.findById(peticion.empresaId);
    if (!empresa) {
      return respuesta.status(404).json({
        exito: false,
        mensaje: 'No se encontró la empresa asociada a esta sesión.'
      });
    }

    const envioAlgunCampoBinance = Boolean(claveApiBinance || secretoApiBinance);

    if (envioAlgunCampoBinance) {
      if (!claveApiBinance || !secretoApiBinance) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'Para actualizar Binance debes ingresar tanto la API Key como la Secret Key.'
        });
      }

      empresa.claveApiBinanceCifrada = cifrarTexto(claveApiBinance);
      empresa.secretoApiBinanceCifrado = cifrarTexto(secretoApiBinance);
      empresa.ultimosDigitosBinance = enmascararClave(claveApiBinance);
    } else if (!empresa.claveApiBinanceCifrada && !claveApiGemini && !eliminarGeminiPersonalizado) {
      return respuesta.status(400).json({
        exito: false,
        mensaje: 'Debes ingresar tu API Key y Secret Key de Binance para guardar la configuración.'
      });
    }

    if (claveApiGemini) {
      empresa.claveApiGeminiCifrada = cifrarTexto(claveApiGemini);
    } else if (eliminarGeminiPersonalizado) {
      empresa.claveApiGeminiCifrada = '';
    }

    await empresa.save();

    return respuesta.status(200).json({
      exito: true,
      mensaje: 'Claves API cifradas con AES-256-GCM y guardadas de forma segura.',
      empresa: construirPerfilPublico(empresa)
    });
  } catch (error) {
    console.error('❌ Error en PUT /api/autenticacion/claves-api:', error);
    return respuesta.status(500).json({
      exito: false,
      mensaje: `No se pudieron guardar las credenciales: ${error.message}`
    });
  }
});

export default enrutadorAutenticacion;
