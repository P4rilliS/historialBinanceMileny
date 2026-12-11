import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { conectarBaseDatos, obtenerEstadoBaseDatos } from './configuracion/baseDatos.js';
import enrutadorAutenticacion from './rutas/rutasAutenticacion.js';
import enrutadorPagos from './rutas/rutasPagos.js';
import enrutadorSuscripcion from './rutas/rutasSuscripcion.js';
import enrutadorSuperAdmin from './rutas/rutasSuperAdmin.js';

const archivoActual = fileURLToPath(import.meta.url);
const directorioServidor = path.dirname(archivoActual);
dotenv.config({ path: path.join(directorioServidor, '.env') });

const aplicacion = express();
const puertoServidor = Number(process.env.PUERTO) || 4000;

aplicacion.use(cors());
aplicacion.use(express.json({ limit: '10mb' }));
aplicacion.use(express.urlencoded({ extended: true }));

// Ruta de diagnóstico rápido del sistema
aplicacion.get('/api/salud', (_peticion, respuesta) => {
  respuesta.status(200).json({
    exito: true,
    servicio: 'Auditoría Binance IA (SaaS Multiempresa)',
    baseDatos: obtenerEstadoBaseDatos(),
    geminiRespaldoConfigurado: Boolean(process.env.CLAVE_API_GEMINI),
    marcaTiempo: new Date().toISOString()
  });
});

// Rutas de autenticación, perfil y configuración cifrada de claves API
aplicacion.use('/api/autenticacion', enrutadorAutenticacion);

// Rutas privadas de auditoría y verificación de pagos (aisladas por empresa)
aplicacion.use('/api/pagos', enrutadorPagos);
aplicacion.use('/api/auditoria', enrutadorPagos);

// Rutas de suscripción y renovación automática por Binance Pay
aplicacion.use('/api/suscripcion', enrutadorSuscripcion);

// Rutas protegidas del Panel de Super Administrador
aplicacion.use('/api/superadmin', enrutadorSuperAdmin);

// Ruta no encontrada
aplicacion.use((_peticion, respuesta) => {
  respuesta.status(404).json({
    exito: false,
    mensaje: 'La ruta solicitada no existe en el servidor de Auditoría Binance IA.'
  });
});

// Manejador global de errores
aplicacion.use((error, _peticion, respuesta, _siguiente) => {
  console.error('❌ Error no controlado en Express:', error);
  respuesta.status(500).json({
    exito: false,
    mensaje: 'Ocurrió un error interno inesperado en el servidor.'
  });
});

const iniciarServidor = async () => {
  try {
    await conectarBaseDatos();
  } catch (error) {
    console.warn(
      '⚠️ El servidor continuará iniciando sin conexión inmediata a la base de datos. Verifica URI_MONGODB o acceso a red:',
      error.message
    );
  }

  aplicacion.listen(puertoServidor, () => {
    console.log(
      `🚀 Servidor Auditoría Binance IA (SaaS Multiempresa) activo en http://localhost:${puertoServidor}`
    );
  });
};

iniciarServidor();
