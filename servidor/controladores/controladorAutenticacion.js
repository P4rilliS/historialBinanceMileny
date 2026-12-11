import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Empresa from '../modelos/Empresa.js';
import ConfiguracionPlataforma from '../modelos/ConfiguracionPlataforma.js';
import { cifrarTexto, enmascararClave } from '../utilidades/cifrado.js';

const EXPRESION_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UN_DIA_MS = 24 * 60 * 60 * 1000;

/**
 * Comprueba si el correo coincide con CORREO_SUPERADMIN configurado en servidor/.env.
 */
export const esCorreoSuperAdmin = (correo) => {
  const correoAdminEnv = (process.env.CORREO_SUPERADMIN || '').trim().toLowerCase();
  if (!correoAdminEnv || !correo) return false;
  return String(correo).trim().toLowerCase() === correoAdminEnv;
};

/**
 * Sincroniza el rol de superadmin y el vencimiento de suscripción de una empresa en MongoDB.
 */
export const sincronizarEstadoEmpresa = async (empresa) => {
  let huboCambios = false;

  if (esCorreoSuperAdmin(empresa.correo)) {
    if (empresa.rol !== 'superadmin') {
      empresa.rol = 'superadmin';
      huboCambios = true;
    }
    if (empresa.estadoSuscripcion !== 'activa') {
      empresa.estadoSuscripcion = 'activa';
      huboCambios = true;
    }
  } else {
    if (!empresa.rol) {
      empresa.rol = 'empresa';
      huboCambios = true;
    }

    if (!empresa.fechaVencimientoSuscripcion) {
      const dias = empresa.diasPruebaOtorgados || 3;
      empresa.fechaVencimientoSuscripcion = new Date(Date.now() + dias * UN_DIA_MS);
      if (!empresa.estadoSuscripcion) {
        empresa.estadoSuscripcion = 'prueba';
      }
      huboCambios = true;
    }

    if (
      empresa.rol !== 'superadmin' &&
      empresa.estadoSuscripcion !== 'suspendida' &&
      new Date() > new Date(empresa.fechaVencimientoSuscripcion) &&
      empresa.estadoSuscripcion !== 'vencida'
    ) {
      empresa.estadoSuscripcion = 'vencida';
      huboCambios = true;
    }
  }

  if (huboCambios) {
    await empresa.save();
  }

  return empresa;
};

/**
 * Proyecta únicamente los datos públicos y seguros de una empresa.
 * Nunca devuelve hashes ni claves API (ni cifradas ni descifradas).
 */
export const construirPerfilPublico = (empresa) => ({
  id: empresa._id,
  nombreEmpresa: empresa.nombreEmpresa,
  correo: empresa.correo,
  rol: empresa.rol || 'empresa',
  estadoSuscripcion: empresa.estadoSuscripcion || 'prueba',
  fechaVencimientoSuscripcion: empresa.fechaVencimientoSuscripcion || null,
  diasPruebaOtorgados: empresa.diasPruebaOtorgados ?? 3,
  saldoAcumuladoUsdt: Number((empresa.saldoAcumuladoUsdt || 0).toFixed(2)),
  totalPagadoHistoricoUsdt: Number((empresa.totalPagadoHistoricoUsdt || 0).toFixed(2)),
  binanceConfigurado: Boolean(
    empresa.claveApiBinanceCifrada && empresa.secretoApiBinanceCifrado
  ),
  ultimosDigitosBinance: empresa.ultimosDigitosBinance || '',
  geminiPersonalizado: Boolean(empresa.claveApiGeminiCifrada),
  fechaRegistro: empresa.fechaRegistro
});

/**
 * Genera un token JWT firmado incluyendo rol, estadoSuscripcion y fechaVencimientoSuscripcion.
 */
export const generarTokenSesion = (empresa) => {
  const secretoJwt = process.env.SECRETO_JWT;
  if (!secretoJwt) {
    throw new Error('La variable SECRETO_JWT no está definida en servidor/.env');
  }

  return jwt.sign(
    {
      empresaId: String(empresa._id),
      correo: empresa.correo,
      nombreEmpresa: empresa.nombreEmpresa,
      rol: empresa.rol || 'empresa',
      estadoSuscripcion: empresa.estadoSuscripcion || 'prueba',
      fechaVencimientoSuscripcion: empresa.fechaVencimientoSuscripcion
        ? new Date(empresa.fechaVencimientoSuscripcion).toISOString()
        : null
    },
    secretoJwt,
    { expiresIn: '7d' }
  );
};

/**
 * POST /api/autenticacion/registrar
 */
export const registrarEmpresa = async (peticion, respuesta) => {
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

    // Lee los días de prueba gratuita configurados globalmente (por defecto 3)
    const configuracionGlobal = await ConfiguracionPlataforma.findOne({
      claveUnica: 'global'
    }).lean();
    const diasPrueba = Number.isFinite(Number(configuracionGlobal?.diasPruebaGratuita))
      ? Number(configuracionGlobal.diasPruebaGratuita)
      : 3;

    const esAdmin = esCorreoSuperAdmin(correo);

    const nuevaEmpresa = await Empresa.create({
      nombreEmpresa,
      correo,
      contrasenaHash,
      rol: esAdmin ? 'superadmin' : 'empresa',
      estadoSuscripcion: esAdmin ? 'activa' : 'prueba',
      diasPruebaOtorgados: diasPrueba,
      fechaVencimientoSuscripcion: new Date(Date.now() + diasPrueba * UN_DIA_MS)
    });

    const token = generarTokenSesion(nuevaEmpresa);

    return respuesta.status(201).json({
      exito: true,
      mensaje: esAdmin
        ? 'Cuenta de Super Administrador registrada correctamente.'
        : `Empresa registrada correctamente con ${diasPrueba} días de prueba gratuita.`,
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
};

/**
 * POST /api/autenticacion/iniciar-sesion
 */
export const iniciarSesionEmpresa = async (peticion, respuesta) => {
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

    await sincronizarEstadoEmpresa(empresa);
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
};

/**
 * GET /api/autenticacion/perfil
 */
export const obtenerPerfilEmpresa = async (peticion, respuesta) => {
  try {
    const empresa = await Empresa.findById(peticion.empresaId);
    if (!empresa) {
      return respuesta.status(404).json({
        exito: false,
        mensaje: 'No se encontró la empresa asociada a esta sesión.'
      });
    }

    await sincronizarEstadoEmpresa(empresa);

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
};

/**
 * PUT /api/autenticacion/claves-api
 */
export const actualizarClavesApi = async (peticion, respuesta) => {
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
};
